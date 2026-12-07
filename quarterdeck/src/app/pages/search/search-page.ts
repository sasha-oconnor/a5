import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { type Observable, catchError, forkJoin, map, of, startWith, switchMap } from 'rxjs';
import { Announcer } from '../../core/a11y/announcer';
import { AnteaterApi, type WebsocQuery } from '../../core/api/anteater-api';
import { type ApiError, toApiError } from '../../core/api/api-error';
import type { ApiWebsoc } from '../../core/api/anteater.types';
import { PlanStore } from '../../core/state/plan-store';
import { SearchState, sectionPasses } from '../../core/state/search-state';
import { TermState } from '../../core/state/term-state';
import type { Offering, Section } from '../../domain/types';
import { SECTION_TYPE_LABEL, flattenWebsoc } from '../../domain/websoc';
import { AsyncState } from '../../shared/async-state';
import { Attribution } from '../../shared/attribution';
import { CourseCard } from '../../shared/course-card';
import { Icon } from '../../shared/icon';
import { CatalogResults } from './catalog-results';
import { RefinePanel } from './refine-panel';
import { SearchForm } from './search-form';
import { SearchStarter } from './search-starter';
import { type SearchScope, sameScope, scopeFromParams, scopeHeading, scopeToParams, websocQuery } from './search-scope';

const PAGE_SIZE = 20;
const TITLE_BATCH = 40;

interface BrowseState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  offerings: Offering[];
  error: ApiError | null;
}

const IDLE: BrowseState = { status: 'idle', offerings: [], error: null };

interface CourseResult {
  key: string;
  offering: Offering;
  sections: Section[];
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

@Component({
  selector: 'qd-search-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SearchForm, SearchStarter, RefinePanel, CatalogResults, CourseCard, AsyncState, Attribution, Icon],
  templateUrl: './search-page.html',
  styleUrl: './search-page.scss',
})
export class SearchPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(AnteaterApi);
  private readonly announcer = inject(Announcer);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly term = inject(TermState);
  protected readonly search = inject(SearchState);
  protected readonly store = inject(PlanStore);

  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  private readonly urlTerm = computed(() => this.params().get('term'));
  protected readonly scope = computed(() => scopeFromParams(this.params()), { equal: sameScope });
  protected readonly heading = computed(() => {
    const s = this.scope();
    return s ? scopeHeading(s, this.term.label()) : '';
  });

  private readonly attempt = signal(0);
  private readonly request = computed(
    () => {
      const s = this.scope();
      const term = this.term.selected();
      const q = s ? websocQuery(s, term) : null;
      return q ? { q, year: term.year, attempt: this.attempt() } : null;
    },
    { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) },
  );

  /** This term's sections for the search in the URL. Only a new search calls the API. */
  protected readonly browse = toSignal(
    toObservable(this.request).pipe(switchMap((req) => (req ? this.load(req.q, req.year) : of(IDLE)))),
    { initialValue: IDLE },
  );

  /** Courses with at least one section left after the refiners. */
  protected readonly results = computed<CourseResult[]>(() => {
    const st = this.browse();
    if (st.status !== 'ready') return [];
    const r = this.search.refiners();
    return st.offerings.flatMap((o) => {
      const sections = o.sections.filter((s) => sectionPasses(s, r, () => this.store.fitFor(o, s).kind === 'conflicts'));
      return sections.length ? [{ key: `${o.courseId}|${o.shortTitle}`, offering: o, sections }] : [];
    });
  });

  /** Totals before refining (cancelled sections don't count while they're hidden by default). */
  private readonly totals = computed(() => {
    const hideCancelled = this.search.refiners().hideCancelled;
    let courses = 0;
    let sections = 0;
    for (const o of this.browse().offerings) {
      const n = hideCancelled ? o.sections.filter((s) => !s.cancelled).length : o.sections.length;
      if (n) courses++;
      sections += n;
    }
    return { courses, sections };
  });

  protected readonly countText = computed(() => {
    const t = this.totals();
    const shown = this.results();
    const sections = shown.reduce((n, c) => n + c.sections.length, 0);
    if (shown.length === t.courses && sections === t.sections) {
      return `${plural(t.courses, 'course', 'courses')}, ${plural(t.sections, 'section', 'sections')}.`;
    }
    return `Showing ${shown.length} of ${plural(t.courses, 'course', 'courses')} (${sections} of ${plural(t.sections, 'section', 'sections')}).`;
  });

  /** Section types in these results, in timetable order, for the type refiner. */
  protected readonly types = computed(() => {
    const present = new Set(this.browse().offerings.flatMap((o) => o.sections.map((s) => s.type)));
    const known = Object.keys(SECTION_TYPE_LABEL).filter((t) => present.has(t));
    return [...known, ...[...present].filter((t) => !known.includes(t)).sort()];
  });

  protected readonly limit = linkedSignal({ source: this.browse, computation: () => PAGE_SIZE });
  protected readonly visible = computed(() => this.results().slice(0, this.limit()));
  protected readonly remaining = computed(() => Math.max(0, this.results().length - this.limit()));

  protected readonly hasPlan = computed(() => this.store.liveSections().length > 0);

  private spoken = '';

  constructor() {
    // A link that names a term (shared, bookmarked, or Back) switches the app to that term.
    const initial = this.urlTerm();
    if (initial) this.term.selectKey(initial);
    effect(() => {
      const key = this.urlTerm();
      if (key) untracked(() => this.term.selectKey(key));
    });

    // Picking another term in the header re-runs this search for that term and keeps the URL honest.
    let previous: string | null = null;
    effect(() => {
      const key = this.term.key();
      const before = previous;
      previous = key;
      if (before === null || before === key) return;
      untracked(() => {
        if (this.scope() && this.urlTerm() !== key) {
          void this.router.navigate([], {
            relativeTo: this.route,
            queryParams: { term: key },
            queryParamsHandling: 'merge',
            replaceUrl: true,
          });
        }
      });
    });

    // Remember this search so course pages can link back to it.
    effect(() => {
      const s = this.scope();
      const key = this.term.key();
      untracked(() => this.search.lastSearch.set(s ? scopeToParams(s, key) : null));
    });

    // Say what the search found, and again when refiners change the count.
    effect(() => {
      const st = this.browse();
      let text = '';
      if (st.status === 'ready') {
        text = st.offerings.length ? `${this.heading()}: ${this.countText()}` : `No classes found. ${this.heading()}.`;
      } else if (st.status === 'error') {
        text = `Search failed. ${st.error?.advice ?? ''}`;
      }
      if (text && text !== this.spoken) {
        this.spoken = text;
        untracked(() => this.announcer.announce(text, 'polite', 600));
      }
    });
  }

  protected go(scope: SearchScope): void {
    this.search.lastMode.set(scope.mode);
    if (sameScope(scope, this.scope())) {
      // Same search again: the results are already here, so take the student to them.
      this.focus('#results-title');
      return;
    }
    void this.router.navigate([], { relativeTo: this.route, queryParams: scopeToParams(scope, this.term.key()) });
  }

  protected retry(): void {
    this.attempt.update((n) => n + 1);
  }

  protected showMore(): void {
    const from = this.limit();
    this.limit.set(from + PAGE_SIZE);
    this.focus(`.results__list > li:nth-child(${from + 1}) h3 a`);
  }

  private focus(selector: string): void {
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus(), {
      injector: this.injector,
    });
  }

  private load(q: WebsocQuery, year: string): Observable<BrowseState> {
    return this.api.websoc(q).pipe(
      switchMap((resp) => this.titles(courseIds(resp)).pipe(map((titles) => flattenWebsoc(resp, year, titles)))),
      map((offerings): BrowseState => ({ status: 'ready', offerings, error: null })),
      catchError((e: unknown) => of<BrowseState>({ status: 'error', offerings: [], error: toApiError(e) })),
      startWith<BrowseState>({ status: 'loading', offerings: [], error: null }),
    );
  }

  /** Full catalog titles ("Design and Analysis of Algorithms"), a few batch calls at most. */
  private titles(ids: string[]): Observable<Map<string, string>> {
    if (!ids.length) return of(new Map());
    const chunks: string[][] = [];
    for (let i = 0; i < ids.length; i += TITLE_BATCH) chunks.push(ids.slice(i, i + TITLE_BATCH));
    // Titles are a nicety: if the catalog is down, results still show with registrar abbreviations.
    return forkJoin(chunks.map((c) => this.api.coursesBatch(c).pipe(catchError(() => of([]))))).pipe(
      map((lists) => new Map(lists.flat().map((c) => [c.id, c.title.trim()]))),
    );
  }
}

function courseIds(resp: ApiWebsoc): string[] {
  const ids = new Set<string>();
  for (const school of resp.schools ?? []) {
    for (const dept of school.departments ?? []) {
      for (const c of dept.courses ?? []) if (c.courseId) ids.add(c.courseId);
    }
  }
  return [...ids];
}
