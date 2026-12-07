import { ChangeDetectionStrategy, Component, computed, effect, inject, input, linkedSignal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { forkJoin, map } from 'rxjs';
import { pageTitle } from '../../core/a11y/title-strategy';
import { AnteaterApi } from '../../core/api/anteater-api';
import { loadable } from '../../core/api/loadable';
import { SearchState } from '../../core/state/search-state';
import { TermState } from '../../core/state/term-state';
import { toPrereqView } from '../../domain/prereq';
import { formatUnitRange } from '../../domain/schedule';
import { courseId, courseLink, slugToDept } from '../../domain/slug';
import { catalogTermName, latestCatalogTerm, termLabel } from '../../domain/types';
import { flattenWebsoc } from '../../domain/websoc';
import { AsyncState } from '../../shared/async-state';
import { Attribution } from '../../shared/attribution';
import { Icon } from '../../shared/icon';
import { PrereqTree } from '../../shared/prereq-tree';
import { Timetable } from '../../shared/timetable';
import { GradePanel } from './grade-panel';

/** "GE II: Science and Technology" -> "GE II (Science and Technology)" */
function geName(ge: string): string {
  const [code, name] = ge.split(/:\s*/);
  return name ? `${code} (${name})` : code;
}

/** "Upper Division (100-199)" -> "Upper division" */
function levelName(level: string): string {
  const base = level.replace(/\s*\(.*\)\s*$/, '').trim();
  return base.charAt(0) + base.slice(1).toLowerCase();
}

/**
 * One course: catalog facts, this term's sections (with Add), grades by instructor, and
 * prerequisites. Four independent API calls, so a slow or failed one never blanks the page.
 */
@Component({
  selector: 'qd-course-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Icon, Timetable, AsyncState, Attribution, PrereqTree, GradePanel],
  templateUrl: './course-page.html',
  styleUrl: './course-page.scss',
})
export class CoursePage {
  private readonly api = inject(AnteaterApi);
  private readonly title = inject(Title);
  protected readonly term = inject(TermState);
  protected readonly search = inject(SearchState);

  /** Route params, bound by the router: /course/:dept/:num (dept is a URL slug). */
  readonly dept = input.required<string>();
  readonly num = input.required<string>();

  protected readonly deptCode = computed(() => slugToDept(this.dept()));
  protected readonly number = computed(() => this.num().toUpperCase());
  protected readonly code = computed(() => `${this.deptCode()} ${this.number()}`);

  private readonly catalogRef = loadable(
    () => courseId(this.deptCode(), this.number()),
    (id) => this.api.course(id),
  );
  protected readonly catalog = this.catalogRef.state;
  protected readonly course = computed(() => this.catalog().value);

  private readonly sectionsRef = loadable(
    () => ({ dept: this.deptCode(), num: this.number(), term: this.term.selected() }),
    ({ dept, num, term }) =>
      this.api
        .websoc({ year: term.year, quarter: term.quarter, department: dept, courseNumber: num })
        .pipe(map((resp) => flattenWebsoc(resp, term.year))),
  );
  protected readonly sections = this.sectionsRef.state;

  private readonly gradesRef = loadable(
    () => ({ dept: this.deptCode(), num: this.number() }),
    ({ dept, num }) => forkJoin({ rows: this.api.gradesByOffering(dept, num), course: this.api.gradesByCourse(dept, num) }),
  );
  protected readonly grades = this.gradesRef.state;

  /** This term's offerings, carrying the catalog title so saved plans get the full name. */
  protected readonly offerings = computed(() => {
    const list = this.sections().value ?? [];
    const title = this.course()?.title?.trim();
    return title && list.length === 1 ? [{ ...list[0], title }] : list;
  });

  protected readonly fullTitle = computed(() => this.course()?.title?.trim() ?? '');
  protected readonly notFound = computed(() => this.catalog().error?.kind === 'not-found');
  protected readonly prereqs = computed(() => {
    const c = this.course();
    return c ? toPrereqView(c.prerequisiteTree, c.prerequisites) : null;
  });

  protected readonly facts = computed(() => {
    const c = this.course();
    if (!c) return [];
    return [
      formatUnitRange({ min: c.minUnits ?? 0, max: c.maxUnits ?? c.minUnits ?? 0 }),
      c.courseLevel ? levelName(c.courseLevel) : '',
      c.departmentName,
    ].filter(Boolean);
  });

  protected readonly geText = computed(() => {
    const list = (this.course()?.geList ?? []).map(geName);
    if (!list.length) return '';
    return list.length === 1 ? list[0] : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
  });

  /** Offered this term? WebSoc decides once it answers; the catalog's term list until then. */
  protected readonly offered = computed(() => {
    const s = this.sections();
    if (s.status === 'ready') return this.offerings().some((o) => o.sections.some((x) => !x.cancelled));
    return this.course()?.terms?.includes(catalogTermName(this.term.selected())) ?? null;
  });

  protected readonly lastOffered = computed(() => {
    const t = latestCatalogTerm(this.course()?.terms ?? [], this.term.selected());
    return t ? termLabel(t) : null;
  });

  /** Instructors teaching this course in the selected term, in WebSoc's spelling. */
  protected readonly teaching = computed(() => [
    ...new Set(this.offerings().flatMap((o) => o.sections.flatMap((s) => s.instructors)).filter((n) => n !== 'STAFF')),
  ]);

  protected readonly details = computed(() => {
    const c = this.course();
    if (!c) return [];
    const rows: { term: string; text: string }[] = [
      { term: 'Restrictions', text: c.restriction },
      { term: 'Corequisites', text: c.corequisites },
      { term: 'Same as', text: c.sameAs },
      { term: 'Overlaps with', text: c.overlap },
      { term: 'Concurrent with', text: c.concurrent },
      { term: 'Grading', text: c.gradingOption },
      { term: 'Repeatability', text: c.repeatability },
    ];
    return rows.map((r) => ({ ...r, text: (r.text ?? '').trim() })).filter((r) => r.text);
  });

  protected readonly backParams = computed(() => this.search.lastSearch());

  protected readonly depLimit = 8;
  protected readonly dependencies = computed(() => this.course()?.dependencies ?? []);
  /** Whether every dependent course is listed; collapses again on another course. */
  protected readonly allDeps = linkedSignal({ source: this.dependencies, computation: () => false });
  protected readonly shownDependencies = computed(() =>
    this.allDeps() ? this.dependencies() : this.dependencies().slice(0, this.depLimit),
  );

  constructor() {
    // The tab title starts as "COMPSCI 161" (from the route) and gains the course name once known.
    effect(() => {
      const t = this.fullTitle();
      if (t) this.title.setTitle(pageTitle(`${this.code()}: ${t}`));
    });
  }

  protected link(dept: string, num: string): string[] {
    return courseLink(dept, num);
  }

  protected retryCatalog(): void {
    this.catalogRef.retry();
  }

  protected retrySections(): void {
    this.sectionsRef.retry();
  }

  protected retryGrades(): void {
    this.gradesRef.retry();
  }
}
