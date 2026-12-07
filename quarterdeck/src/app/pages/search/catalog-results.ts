import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { Announcer } from '../../core/a11y/announcer';
import { AnteaterApi } from '../../core/api/anteater-api';
import { type ApiError, toApiError } from '../../core/api/api-error';
import type { ApiCatalogCourse } from '../../core/api/anteater.types';
import { TermState } from '../../core/state/term-state';
import { formatUnitRange } from '../../domain/schedule';
import { courseLink } from '../../domain/slug';
import { catalogTermName } from '../../domain/types';
import { AsyncState } from '../../shared/async-state';
import { Icon } from '../../shared/icon';

const PAGE = 25;
const MAX = 100;

interface CatalogState {
  status: 'loading' | 'ready' | 'error';
  courses: ApiCatalogCourse[];
  error: ApiError | null;
}

/** "GE II: Science and Technology" -> "GE II" */
function geShortName(ge: string): string {
  return ge.split(':')[0].trim();
}

/**
 * Title search runs against the whole catalog (WebSoc only knows registrar abbreviations like
 * "DES&ANALYS OF ALGOR"), then stamps each course offered or not offered this term.
 */
@Component({
  selector: 'qd-catalog-results',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, AsyncState, Icon],
  template: `
    @switch (data().status) {
      @case ('error') {
        <qd-async-state status="error" [error]="data().error" what="courses" (retry)="attempt.set(attempt() + 1)" />
      }
      @default {
        @if (data().status === 'loading' && !data().courses.length) {
          <qd-async-state status="loading" what="courses" />
        } @else if (sorted().length === 0) {
          <div class="qd-ticket qd-ticket--flat empty">
            <h3>No courses match “{{ q() }}”</h3>
            <p>Try a shorter word, like “psych” instead of “psychology”, or browse by department.</p>
          </div>
        } @else {
          <p class="count">{{ summary() }}</p>
          <ol class="list" role="list">
            @for (c of sorted(); track c.id) {
              <li class="qd-ticket qd-course cat" [class.cat--off]="!offered(c)" [attr.data-i]="$index">
                <h3 class="qd-course__title">
                  <a [routerLink]="link(c)">
                    <span class="qd-course__code">{{ c.department }} {{ c.courseNumber }}</span
                    ><span class="visually-hidden">: </span><span class="qd-course__name">{{ c.title.trim() }}</span>
                  </a>
                </h3>
                <p class="qd-course__meta">
                  <span>{{ units(c) }}</span>
                  @for (g of c.geList; track g) {
                    <span aria-hidden="true">·</span><span>{{ ge(g) }}</span>
                  }
                  @if (offered(c)) {
                    <span class="qd-stamp qd-stamp--ok"><qd-icon name="check" />Offered {{ term.label() }}</span>
                  } @else {
                    <span class="qd-stamp qd-stamp--plain">Not offered {{ term.label() }}</span>
                  }
                </p>
                <p class="cat__desc">{{ c.description }}</p>
              </li>
            }
          </ol>
          @if (canLoadMore()) {
            <button type="button" class="qd-btn more" [attr.aria-disabled]="data().status === 'loading' ? true : null" (click)="more()">
              <qd-icon name="plus" />{{ data().status === 'loading' ? 'Loading more…' : 'Show more matches' }}
            </button>
          }
        }
      }
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--qd-space-5);
    }
    .list {
      display: grid;
      gap: var(--qd-space-5);
    }
    .cat {
      display: grid;
      gap: var(--qd-space-2);
    }
    .cat--off {
      --qd-copy: var(--qd-copy-7);
    }
    .cat__desc {
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
      color: var(--qd-ink-soft);
      font-size: var(--qd-text-sm);
    }
    .count {
      font-weight: 650;
    }
    .more {
      justify-self: start;
    }
    .empty {
      display: grid;
      gap: var(--qd-space-2);
    }
  `,
})
export class CatalogResults {
  private readonly api = inject(AnteaterApi);
  private readonly announcer = inject(Announcer);
  protected readonly term = inject(TermState);

  readonly q = input.required<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  /** How many matches to ask for; a new search starts back at one page. */
  protected readonly take = linkedSignal({ source: this.q, computation: () => PAGE });
  protected readonly attempt = signal(0);
  private last: { q: string; courses: ApiCatalogCourse[] } = { q: '', courses: [] };
  private focusFrom: number | null = null;

  private readonly request = computed(() => ({ q: this.q(), take: this.take(), attempt: this.attempt() }));

  protected readonly data = toSignal(
    toObservable(this.request).pipe(
      switchMap(({ q, take }) => {
        // Loading more keeps the matches already on screen.
        const keep = this.last.q === q ? this.last.courses : [];
        return this.api.searchCourses(q, take).pipe(
          map((courses): CatalogState => {
            this.last = { q, courses };
            return { status: 'ready', courses, error: null };
          }),
          catchError((e: unknown) => of<CatalogState>({ status: 'error', courses: [], error: toApiError(e) })),
          startWith<CatalogState>({ status: 'loading', courses: keep, error: null }),
        );
      }),
    ),
    { initialValue: { status: 'loading', courses: [], error: null } satisfies CatalogState },
  );

  private readonly termName = computed(() => catalogTermName(this.term.selected()));

  /** Courses offered this term first, then the rest, each in catalog order. */
  protected readonly sorted = computed(() => {
    const all = this.data().courses;
    return [...all.filter((c) => this.offered(c)), ...all.filter((c) => !this.offered(c))];
  });

  protected readonly summary = computed(() => {
    const all = this.sorted();
    const on = all.filter((c) => this.offered(c)).length;
    const n = all.length;
    return `${n} ${n === 1 ? 'course matches' : 'courses match'}. ${on} ${on === 1 ? 'is' : 'are'} offered in ${this.term.label()}.`;
  });

  /** A full page back means there may be more; while more load, the button stays put. */
  protected readonly canLoadMore = computed(() => {
    const st = this.data();
    if (st.status === 'loading') return st.courses.length > 0;
    return st.courses.length >= this.take() && this.take() < MAX;
  });

  constructor() {
    effect(() => {
      const st = this.data();
      untracked(() => {
        if (st.status === 'ready') {
          const text = st.courses.length ? this.summary() : `No courses match ${this.q()}.`;
          this.announcer.announce(text, 'polite', 500);
          this.focusNewMatches();
        } else if (st.status === 'error') {
          this.announcer.announce(`Search failed. ${st.error?.advice ?? ''}`);
        }
      });
    });
  }

  /** After "Show more", move focus to the first new match so keyboard users continue from there. */
  private focusNewMatches(): void {
    const from = this.focusFrom;
    this.focusFrom = null;
    if (from === null) return;
    afterNextRender(
      () => this.host.nativeElement.querySelector<HTMLElement>(`li[data-i="${from}"] h3 a`)?.focus(),
      { injector: this.injector },
    );
  }

  protected offered(c: ApiCatalogCourse): boolean {
    return c.terms?.includes(this.termName()) ?? false;
  }

  protected link(c: ApiCatalogCourse): string[] {
    return courseLink(c.department, c.courseNumber);
  }

  protected units(c: ApiCatalogCourse): string {
    return formatUnitRange({ min: c.minUnits ?? 0, max: c.maxUnits ?? c.minUnits ?? 0 });
  }

  protected ge(g: string): string {
    return geShortName(g);
  }

  protected more(): void {
    if (this.data().status === 'loading') return;
    this.focusFrom = this.data().courses.length;
    this.take.update((t) => Math.min(MAX, t + PAGE));
  }
}
