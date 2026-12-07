import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { PlanStore, describeConflict } from '../core/state/plan-store';
import { formatDate, formatDays, formatTimeRange, spokenTimeRange } from '../domain/schedule';
import type { PlannedSection } from '../domain/plan';
import type { Offering, Section } from '../domain/types';
import { instructorDisplay, sectionName, sectionTypeLabel } from '../domain/websoc';
import { FitBadge } from './fit-badge';
import { Icon } from './icon';
import { SeatMeter } from './seat-meter';
import { StatusBadge } from './status-badge';

/** "A", "A and B", "A, B, and C" */
export function joinNames(names: readonly string[]): string {
  if (names.length <= 2) return names.join(' and ');
  return `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`;
}

/**
 * One section as a timetable row: what it is, who teaches it, when and where it meets, seats,
 * status, and how it fits the open plan, with an Add or Remove button. Used on the search,
 * course, and plan pages. Days and times are spelled out for screen readers.
 */
@Component({
  selector: 'li[qd-section-row]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, SeatMeter, StatusBadge, FitBadge],
  host: {
    class: 'qd-row',
    '[class.qd-row--conflict]': 'conflicting()',
    '[class.qd-hatch]': 'conflicting()',
    '[class.qd-row--cancelled]': 'section().cancelled',
  },
  template: `
    <div class="qd-row__sec">
      @if (showCourse()) {
        <span class="qd-row__course">{{ offering().dept }} {{ offering().number }}</span>
      }
      <span class="qd-row__name">{{ typeLabel() }} {{ section().num }}</span>
      <span class="qd-row__code">Code {{ section().code }}</span>
    </div>

    <div class="qd-row__inst"><span class="visually-hidden">Taught by </span>{{ instructors() }}</div>

    <div class="qd-row__when">
      @for (m of section().meetings; track $index) {
        @if (m.tba) {
          <span class="qd-row__meet qd-row__meet--none">Time to be announced</span>
        } @else {
          <span class="qd-row__meet">
            <span aria-hidden="true">{{ days(m.days) }} {{ time(m.start, m.end) }}</span>
            <span class="visually-hidden">{{ days(m.days, 'long') }}, {{ spoken(m.start, m.end) }}</span>
            @if (m.rooms.length) {
              <span class="qd-row__sep" aria-hidden="true"> · </span>
              <span class="qd-row__room"><span class="visually-hidden">in </span>{{ m.rooms.join(', ') }}</span>
            }
          </span>
        }
      } @empty {
        <span class="qd-row__meet qd-row__meet--none">No meeting time listed</span>
      }
      @if (finalText(); as f) {
        <span class="qd-row__final">Final <span class="qd-row__final-when">{{ f }}</span></span>
      }
    </div>

    <div class="qd-row__seats"><qd-seat-meter [section]="section()" /></div>

    <div class="qd-row__status">
      <qd-status-badge [status]="section().status" [cancelled]="section().cancelled" />
    </div>

    <div class="qd-row__plan">
      @if (badge(); as kind) {
        <qd-fit-badge [kind]="kind" [planName]="planName()" />
      }
      @if (!section().cancelled || inPlan()) {
        <button
          type="button"
          class="qd-btn qd-btn--sm"
          [class.qd-btn--primary]="!inPlan()"
          (click)="toggle()"
        >
          <qd-icon [name]="inPlan() ? 'minus' : 'plus'" />
          {{ inPlan() ? 'Remove' : 'Add' }}<span class="visually-hidden">
            {{ fullName() }} {{ inPlan() ? 'from' : 'to' }} {{ planName() }}</span
          >
        </button>
      }
    </div>

    @if (conflictText(); as text) {
      <p class="qd-row__note"><qd-icon name="alert" /><span>{{ text }}</span></p>
    }
    @if (missing()) {
      <p class="qd-row__note">
        <qd-icon name="alert" /><span>Not in the latest schedule. It may have been cancelled or renumbered, so check WebReg.</span>
      </p>
    }
  `,
})
export class SectionRow {
  private readonly store = inject(PlanStore);

  readonly offering = input.required<Offering>();
  readonly section = input.required<Section>();
  /** Show the course code above the section name (when rows from many courses mix). */
  readonly showCourse = input(false);
  /** On the plan page every row is in the plan, so only a clash earns a stamp. */
  readonly context = input<'browse' | 'plan'>('browse');

  private readonly busy = signal(false);

  protected readonly typeLabel = computed(() => sectionTypeLabel(this.section().type));
  protected readonly fullName = computed(() => sectionName(this.offering(), this.section()));
  protected readonly instructors = computed(() => joinNames(this.section().instructors.map(instructorDisplay)));
  protected readonly inPlan = computed(() => this.store.has(this.section().code));
  protected readonly planName = computed(() => this.store.active()?.name ?? 'your plan');
  protected readonly fit = computed(() => this.store.fitFor(this.offering(), this.section()));
  /** What this section clashes with: plan sections it would hit, or (if planned) already hits. */
  private readonly clashes = computed(() => {
    const fit = this.fit();
    if (fit.kind === 'in-plan') return [...new Set(this.store.conflictsFor(this.section().code))];
    if (fit.kind !== 'conflicts') return [];
    const byCode = new Map(fit.with.map((p) => [p.code, p]));
    return [...new Set(fit.conflicts.map((c) => describeConflict(c, byCode.get(c.b)!)))];
  });
  protected readonly conflicting = computed(() => this.clashes().length > 0);
  protected readonly conflictText = computed(() =>
    this.conflicting() ? `Clashes with ${joinNames(this.clashes())}.` : null,
  );
  protected readonly missing = computed(() => (this.section() as Partial<PlannedSection>).missing === true);

  /** The stamp in the plan column: Fits, Conflicts, In Plan A, or nothing. */
  protected readonly badge = computed(() => {
    const kind = this.fit().kind;
    if (kind === 'no-plan') return null;
    if (kind === 'in-plan' && this.conflicting()) return 'conflicts';
    if (kind === 'in-plan' && this.context() === 'plan') return null;
    return kind;
  });

  protected readonly finalText = computed(() => {
    const f = this.section().final;
    if (f.kind !== 'scheduled' || !f.date || f.start === undefined || f.end === undefined) return null;
    return `${formatDate(f.date)}, ${formatTimeRange(f.start, f.end)}`;
  });

  protected days = formatDays;
  protected time = formatTimeRange;
  protected spoken = spokenTimeRange;

  protected async toggle(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      if (this.inPlan()) await this.store.remove(this.section().code);
      else await this.store.add(this.offering(), this.section());
    } finally {
      this.busy.set(false);
    }
  }
}
