import { Injectable, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import type { Params } from '@angular/router';
import { BehaviorSubject, catchError, map, of, startWith, switchMap } from 'rxjs';
import type { DayCode, Section } from '../../domain/types';
import { AnteaterApi } from '../api/anteater-api';
import type { ApiDepartment } from '../api/anteater.types';

/** What the student can look up by. Each maps to one Anteater API parameter. */
export type SearchMode = 'dept' | 'ge' | 'instructor' | 'title';

export type Division = '' | 'LowerDiv' | 'UpperDiv' | 'Graduate';

export const DIVISIONS: readonly { value: Division; label: string }[] = [
  { value: '', label: 'Any level' },
  { value: 'LowerDiv', label: 'Lower division (1 to 99)' },
  { value: 'UpperDiv', label: 'Upper division (100 to 199)' },
  { value: 'Graduate', label: 'Graduate (200 and up)' },
];

/** UCI general education categories, as the API names them. */
export const GE_CATEGORIES: readonly { value: string; label: string }[] = [
  { value: 'GE-1A', label: 'GE Ia: Lower-Division Writing' },
  { value: 'GE-1B', label: 'GE Ib: Upper-Division Writing' },
  { value: 'GE-2', label: 'GE II: Science and Technology' },
  { value: 'GE-3', label: 'GE III: Social and Behavioral Sciences' },
  { value: 'GE-4', label: 'GE IV: Arts and Humanities' },
  { value: 'GE-5A', label: 'GE Va: Quantitative Literacy' },
  { value: 'GE-5B', label: 'GE Vb: Formal Reasoning' },
  { value: 'GE-6', label: 'GE VI: Language Other Than English' },
  { value: 'GE-7', label: 'GE VII: Multicultural Studies' },
  { value: 'GE-8', label: 'GE VIII: International/Global Issues' },
];

export function geLabel(value: string): string {
  return GE_CATEGORIES.find((g) => g.value === value)?.label ?? value;
}

/** Short GE name for headings: "GE II" */
export function geShort(value: string): string {
  return geLabel(value).split(':')[0];
}

/** Weekdays a student can switch off. Weekend meetings are rare and always shown. */
export const WEEKDAYS: readonly DayCode[] = ['M', 'Tu', 'W', 'Th', 'F'];

export const START_OPTIONS: readonly { value: number; label: string }[] = [
  { value: 8 * 60, label: '8:00 am or later' },
  { value: 9 * 60, label: '9:00 am or later' },
  { value: 10 * 60, label: '10:00 am or later' },
  { value: 11 * 60, label: '11:00 am or later' },
  { value: 12 * 60, label: 'Noon or later' },
  { value: 13 * 60, label: '1:00 pm or later' },
];

export const END_OPTIONS: readonly { value: number; label: string }[] = [
  { value: 12 * 60, label: 'By noon' },
  { value: 14 * 60, label: 'By 2:00 pm' },
  { value: 15 * 60, label: 'By 3:00 pm' },
  { value: 16 * 60, label: 'By 4:00 pm' },
  { value: 17 * 60, label: 'By 5:00 pm' },
  { value: 18 * 60, label: 'By 6:00 pm' },
  { value: 20 * 60, label: 'By 8:00 pm' },
];

export interface Refiners {
  openOnly: boolean;
  fitsOnly: boolean;
  hideCancelled: boolean;
  offDays: readonly DayCode[];
  startAfter: number | null;
  endBy: number | null;
  type: string;
}

export const DEFAULT_REFINERS: Refiners = {
  openOnly: false,
  fitsOnly: false,
  hideCancelled: true,
  offDays: [],
  startAfter: null,
  endBy: null,
  type: '',
};

/**
 * True when a section passes the in-browser refiners. `conflicts` says whether it clashes with
 * the open plan (only consulted when fitsOnly is on).
 */
export function sectionPasses(s: Section, r: Refiners, conflicts: () => boolean): boolean {
  if (r.hideCancelled && s.cancelled) return false;
  if (r.openOnly && s.status !== 'open') return false;
  if (r.type && s.type !== r.type) return false;
  for (const m of s.meetings) {
    if (m.tba) continue;
    if (r.offDays.length && m.days.some((d) => r.offDays.includes(d))) return false;
    if (r.startAfter !== null && m.start < r.startAfter) return false;
    if (r.endBy !== null && m.end > r.endBy) return false;
  }
  if (r.fitsOnly && conflicts()) return false;
  return true;
}

/** Search settings that should outlive a trip to a course page and back. */
@Injectable({ providedIn: 'root' })
export class SearchState {
  private readonly api = inject(AnteaterApi);

  readonly refiners = signal<Refiners>(DEFAULT_REFINERS);

  /** How many refiners differ from the defaults (shown on the mobile "Refine" button). */
  readonly activeRefiners = computed(() => {
    const r = this.refiners();
    return (
      Number(r.openOnly) +
      Number(r.fitsOnly) +
      Number(!r.hideCancelled) +
      Number(r.offDays.length > 0) +
      Number(r.startAfter !== null) +
      Number(r.endBy !== null) +
      Number(!!r.type)
    );
  });

  /** The mode picked last, used when the page opens without a search in the URL. */
  readonly lastMode = signal<SearchMode>('dept');

  /** Query params of the last search, so a course page can link back to the results. */
  readonly lastSearch = signal<Params | null>(null);

  private readonly loadDepartments = new BehaviorSubject<void>(undefined);

  /** Departments for the picker: loaded once per session (the API caches it too). */
  readonly departments = toSignal(
    this.loadDepartments.pipe(
      switchMap(() =>
        this.api.departments().pipe(
          map((list): DepartmentsState => ({ status: 'ready', list: sortDepartments(list) })),
          catchError(() => of<DepartmentsState>({ status: 'error', list: [] })),
          startWith<DepartmentsState>({ status: 'loading', list: [] }),
        ),
      ),
    ),
    { initialValue: { status: 'loading', list: [] } satisfies DepartmentsState },
  );

  retryDepartments(): void {
    this.loadDepartments.next();
  }

  update(patch: Partial<Refiners>): void {
    this.refiners.update((r) => ({ ...r, ...patch }));
  }

  toggleDay(day: DayCode): void {
    this.refiners.update((r) => ({
      ...r,
      offDays: r.offDays.includes(day) ? r.offDays.filter((d) => d !== day) : [...r.offDays, day],
    }));
  }

  reset(): void {
    this.refiners.set(DEFAULT_REFINERS);
  }
}

export interface DepartmentsState {
  status: 'loading' | 'ready' | 'error';
  list: ApiDepartment[];
}

function sortDepartments(list: readonly ApiDepartment[]): ApiDepartment[] {
  return [...list].sort((a, b) => a.deptCode.localeCompare(b.deptCode));
}
