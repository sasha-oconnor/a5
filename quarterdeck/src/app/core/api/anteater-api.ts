import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, shareReplay, throwError } from 'rxjs';
import { ApiError, toApiError } from './api-error';
import type {
  ApiCatalogCourse,
  ApiDepartment,
  ApiEnvelope,
  ApiGradeRow,
  ApiTerm,
  ApiTermCalendar,
  ApiWebsoc,
  Quarter,
} from './anteater.types';

export const ANTEATER_BASE = 'https://anteaterapi.com/v2/rest';

/** Server-side scope of a WebSoc search. At least one of department, ge, instructorName, sectionCodes. */
export interface WebsocQuery {
  year: string;
  quarter: Quarter;
  department?: string;
  ge?: string;
  courseNumber?: string;
  /** LowerDiv | UpperDiv | Graduate: narrows a department, never a filter on its own. */
  division?: string;
  instructorName?: string;
  sectionCodes?: string;
}

const FIVE_MINUTES = 5 * 60 * 1000; // matches the API's cache-control: max-age=300
const SESSION = Number.POSITIVE_INFINITY;

interface CacheEntry {
  expires: number;
  value: Observable<unknown>;
}

/**
 * Typed access to the Anteater API (ICS Student Council). Requests are plain GETs with no custom
 * headers, so browsers never send a CORS preflight. Identical requests share one in-flight call
 * and are cached (live seat data for five minutes, everything else for the session) to stay far
 * below the API's 1000 requests/hour limit. Failed calls are never cached.
 */
@Injectable({ providedIn: 'root' })
export class AnteaterApi {
  private readonly http = inject(HttpClient);
  private readonly cache = new Map<string, CacheEntry>();

  terms(): Observable<ApiTerm[]> {
    return this.get<ApiTerm[]>('/websoc/terms', {}, SESSION);
  }

  departments(): Observable<ApiDepartment[]> {
    return this.get<ApiDepartment[]>('/websoc/departments', {}, SESSION);
  }

  /** This term's sections. Live data, cached for five minutes. */
  websoc(query: WebsocQuery): Observable<ApiWebsoc> {
    if (!query.department && !query.ge && !query.instructorName && !query.sectionCodes) {
      // Without a filter WebSoc returns the entire quarter (about 8 MB). Never send that.
      return throwError(() => new ApiError('invalid', 'Pick a department, GE category, or instructor first.'));
    }
    return this.get<ApiWebsoc>('/websoc', { ...query, cancelledCourses: 'Include' }, FIVE_MINUTES);
  }

  /** Fresh seat data for specific sections, skipping the cache (the user asked to refresh). */
  refreshSections(year: string, quarter: Quarter, sectionCodes: string[]): Observable<ApiWebsoc> {
    return this.get<ApiWebsoc>(
      '/websoc',
      { year, quarter, sectionCodes: sectionCodes.join(','), cancelledCourses: 'Include' },
      FIVE_MINUTES,
      true,
    );
  }

  /** Full catalog records for many courses in one call (unknown ids are skipped). */
  coursesBatch(ids: string[]): Observable<ApiCatalogCourse[]> {
    const unique = [...new Set(ids)].sort();
    if (unique.length === 0) return new Observable((s) => (s.next([]), s.complete()));
    return this.get<ApiCatalogCourse[]>('/courses/batch', { ids: unique.join(',') }, SESSION);
  }

  /** Catalog search by words in the course title. */
  searchCourses(titleContains: string, take = 25, skip = 0): Observable<ApiCatalogCourse[]> {
    return this.get<ApiCatalogCourse[]>(
      '/courses',
      { titleContains: titleContains.trim(), take: String(take), skip: String(skip) },
      SESSION,
    );
  }

  course(id: string): Observable<ApiCatalogCourse> {
    return this.get<ApiCatalogCourse>(`/courses/${encodeURIComponent(id)}`, {}, SESSION);
  }

  /** Grade totals for one course, one row per instructor, across every term on record. */
  gradesByOffering(department: string, courseNumber: string): Observable<ApiGradeRow[]> {
    return this.get<ApiGradeRow[]>('/grades/aggregateByOffering', { department, courseNumber }, SESSION);
  }

  /** Grade totals for one course across all instructors (with the API's +/- aware GPA). */
  gradesByCourse(department: string, courseNumber: string): Observable<ApiGradeRow | null> {
    return this.get<ApiGradeRow[]>('/grades/aggregateByCourse', { department, courseNumber }, SESSION).pipe(
      map((rows) => rows[0] ?? null),
    );
  }

  calendar(year: string, quarter: Quarter): Observable<ApiTermCalendar> {
    return this.get<ApiTermCalendar>('/calendar', { year, quarter }, SESSION);
  }

  private get<T>(
    path: string,
    params: Record<string, string | undefined>,
    ttl: number,
    bypassCache = false,
  ): Observable<T> {
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') clean[k] = v;
    }
    const httpParams = new HttpParams({ fromObject: clean });
    const key = `${path}?${httpParams.toString()}`;
    const now = Date.now();
    const hit = this.cache.get(key);
    if (!bypassCache && hit && hit.expires > now) return hit.value as Observable<T>;

    const request = this.http.get<ApiEnvelope<T>>(`${ANTEATER_BASE}${path}`, { params: httpParams }).pipe(
      map((body) => {
        if (!body.ok || body.data === undefined) {
          throw new ApiError('invalid', body.message ?? 'Unexpected response from the Anteater API.');
        }
        return body.data;
      }),
      catchError((err: unknown) => {
        this.cache.delete(key);
        return throwError(() => toApiError(err));
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    this.cache.set(key, { expires: now + ttl, value: request });
    return request;
  }
}
