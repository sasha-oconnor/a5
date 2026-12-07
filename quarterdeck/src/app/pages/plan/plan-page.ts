import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Announcer } from '../../core/a11y/announcer';
import { AnteaterApi } from '../../core/api/anteater-api';
import { toApiError } from '../../core/api/api-error';
import { loadable } from '../../core/api/loadable';
import { PlanStore } from '../../core/state/plan-store';
import { TermState } from '../../core/state/term-state';
import type { PlannedSection } from '../../domain/plan';
import { formatDate, formatDays, spokenTimeRange } from '../../domain/schedule';
import { courseLink } from '../../domain/slug';
import type { Offering } from '../../domain/types';
import { buildWeek, finalsFor, gridBlockWidth } from '../../domain/week';
import { sectionName } from '../../domain/websoc';
import { Attribution } from '../../shared/attribution';
import { CourseCard } from '../../shared/course-card';
import { Icon } from '../../shared/icon';
import { RemWidth } from '../../shared/rem-width';
import { FinalsList } from './finals-list';
import { KeyDates } from './key-dates';
import { PlanExport } from './plan-export';
import { PlanSwitcher, statsSentence } from './plan-switcher';
import { WeekGrid } from './week-grid';

/** The student's Grid or List pick, remembered while the app stays open (null: not picked yet). */
const weekChoice = signal<'grid' | 'list' | null>(null);

interface RefreshNote {
  kind: 'changes' | 'error';
  title: string;
  items: string[];
}

/** "today at 2:41 pm" or "Dec 6 at 2:41 pm" */
function when(ts: number): string {
  const d = new Date(ts);
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase();
  if (d.toDateString() === new Date().toDateString()) return `today at ${time}`;
  return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} at ${time}`;
}

/**
 * My quarter: the open plan for the selected term. Its week (grid or day-by-day list), any
 * conflicts spelled out with a way to fix them, each course's sections with live seat
 * refresh, finals, the term's key dates, and ways to take the plan elsewhere.
 */
@Component({
  selector: 'qd-plan-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Icon, RemWidth, Attribution, CourseCard, PlanSwitcher, WeekGrid, FinalsList, KeyDates, PlanExport],
  templateUrl: './plan-page.html',
  styleUrl: './plan-page.scss',
})
export class PlanPage {
  protected readonly store = inject(PlanStore);
  protected readonly term = inject(TermState);
  private readonly api = inject(AnteaterApi);
  private readonly announcer = inject(Announcer);

  protected readonly plan = this.store.active;
  protected readonly hasSections = computed(() => this.store.sections().length > 0);
  protected readonly week = computed(() => buildWeek(this.store.sections()));
  protected readonly finals = computed(() => finalsFor(this.store.sections(), this.store.conflicts()));
  /** The week's width in rem, once measured. */
  protected readonly weekWidth = signal(0);

  /**
   * Grid or List: the student's pick if they made one. Otherwise the grid, unless side-by-side
   * clashes would squeeze its blocks under 6rem, too narrow for a course code and its time.
   */
  protected readonly view = computed((): 'grid' | 'list' => {
    const picked = weekChoice();
    if (picked) return picked;
    const width = this.weekWidth();
    return !width || gridBlockWidth(this.week(), width) >= 6 ? 'grid' : 'list';
  });

  protected chooseView(view: 'grid' | 'list'): void {
    weekChoice.set(view);
  }

  /** The plan's sections grouped into courses, in catalog order, for the course cards. */
  protected readonly courses = computed<Offering[]>(() => {
    const byCourse = new Map<string, Offering>();
    for (const s of this.store.sections()) {
      const course = byCourse.get(s.courseId) ?? {
        courseId: s.courseId,
        dept: s.dept,
        number: s.number,
        title: s.title,
        shortTitle: s.shortTitle,
        comment: '',
        sections: [],
      };
      course.sections.push(s);
      byCourse.set(s.courseId, course);
    }
    return [...byCourse.values()].sort(
      (a, b) => a.dept.localeCompare(b.dept) || a.number.localeCompare(b.number, 'en', { numeric: true }),
    );
  });

  /** Each clash as a sentence, with links to the courses' other sections. */
  protected readonly conflictItems = computed(() => {
    const byCode = new Map(this.store.sections().map((s) => [s.code, s]));
    return this.store.conflicts().flatMap((c, i) => {
      const a = byCode.get(c.a);
      const b = byCode.get(c.b);
      if (!a || !b) return [];
      const text =
        c.kind === 'final'
          ? `The ${a.dept} ${a.number} and ${b.dept} ${b.number} finals overlap on ${formatDate(c.date ?? '', 'long')}, ${spokenTimeRange(c.start, c.end)}.`
          : `${sectionName(a, a)} and ${sectionName(b, b)} overlap on ${formatDays(c.days, 'long')}, ${spokenTimeRange(c.start, c.end)}.`;
      const courses = [a, b].filter((s, j, all) => all.findIndex((x) => x.courseId === s.courseId) === j);
      return [
        {
          id: `${c.kind}-${c.a}-${c.b}-${i}`,
          text,
          links: courses.map((s) => ({ label: `${s.dept} ${s.number}`, link: courseLink(s.dept, s.number) })),
        },
      ];
    });
  });

  protected readonly summary = computed(() => {
    const p = this.plan();
    const term = this.term.label();
    if (!p) return `Nothing planned for ${term} yet.`;
    if (!p.sections.length) return `${p.name} for ${term} is empty.`;
    return `${p.name} for ${term}: ${statsSentence(p)}.`;
  });

  private readonly calendarRef = loadable(
    () => this.term.selected(),
    (t) => this.api.calendar(t.year, t.quarter),
  );
  protected readonly calendar = this.calendarRef.state;

  protected readonly refreshing = signal(false);
  /** What the last seat refresh found; cleared when another plan opens. */
  protected readonly refreshNote = linkedSignal<string | undefined, RefreshNote | null>({
    source: () => this.plan()?.id,
    computation: () => null,
  });

  protected readonly seatsText = computed(() => {
    const checked = this.plan()?.seatsCheckedAt;
    return checked ? `Seats checked ${when(checked)}.` : 'Seat counts are from when you added each section.';
  });

  protected name(s: PlannedSection): string {
    return sectionName(s, s);
  }

  protected retryCalendar(): void {
    this.calendarRef.retry();
  }

  protected async refreshSeats(): Promise<void> {
    if (this.refreshing()) return;
    this.refreshing.set(true);
    this.announcer.now('Checking seats.');
    try {
      const result = await this.store.refreshSeats();
      if (!result) return;
      const items = [...result.changes, ...result.missing];
      const title = items.length
        ? `${items.length} ${items.length === 1 ? 'change' : 'changes'} since you added these sections or last checked:`
        : 'Nothing changed. The seat counts below are current.';
      this.refreshNote.set({ kind: 'changes', title, items });
      this.announcer.now(items.length ? `Seats checked. ${title} ${items.join(' ')}` : `Seats checked. ${title}`);
    } catch (e) {
      const advice = toApiError(e).advice;
      this.refreshNote.set({
        kind: 'error',
        title: "Couldn't check seats.",
        items: [`${advice} Your plan is still saved, with the seat counts from before.`],
      });
      this.announcer.now(`Couldn't check seats. ${advice}`);
    } finally {
      this.refreshing.set(false);
    }
  }
}
