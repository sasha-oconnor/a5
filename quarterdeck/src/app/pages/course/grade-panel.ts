import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { Announcer } from '../../core/a11y/announcer';
import type { ApiGradeRow } from '../../core/api/anteater.types';
import { type GradeSummary, byInstructor, formatCount, gradeSentence, summarize } from '../../domain/grades';
import { instructorDisplay } from '../../domain/websoc';
import { GradeChart } from '../../shared/grade-chart';
import { Icon } from '../../shared/icon';

/**
 * Grades for one course: every instructor on record, with the ones teaching this term a
 * click away. Picking an instructor shows their distribution against the course as a whole.
 */
@Component({
  selector: 'qd-grade-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [GradeChart, Icon],
  template: `
    @if (!overall().total) {
      <p class="qd-muted">No grades on record for this course yet. New and rarely offered courses often have none.</p>
    } @else {
      <div class="gp__top">
        <p class="gp__gpa">
          @if (shown().gpa !== null) {
            <span class="gp__num">{{ shown().gpa!.toFixed(2) }}</span>
            <span class="gp__lbl"
              >average GPA
              @if (who() && overall().gpa !== null) {
                <span class="gp__vs">All instructors: {{ overall().gpa!.toFixed(2) }}</span>
              }
            </span>
          } @else {
            <span class="gp__lbl">Graded Pass/No Pass, so there's no GPA.</span>
          }
        </p>

        <div class="gp__controls">
          <div class="qd-field">
            <label class="qd-label" for="gp-who">Instructor</label>
            <select id="gp-who" class="qd-select" (change)="pick(value($event))">
              <option value="" [selected]="!who()">All instructors ({{ count(overall().total) }} grades)</option>
              @for (i of instructors(); track i.label) {
                <option [value]="i.label" [selected]="i.label === who()">
                  {{ name(i.label) }} ({{ count(i.total) }}){{ teachingNow(i.label) ? ', teaching ' + termLabel() : '' }}
                </option>
              }
            </select>
          </div>
          <fieldset class="qd-fieldset">
            <legend class="qd-label">Show as</legend>
            <div class="qd-segmented">
              <label><input type="radio" name="gp-view" value="chart" [checked]="view() === 'chart'" (change)="view.set('chart')" /><qd-icon name="bars" />Chart</label>
              <label><input type="radio" name="gp-view" value="table" [checked]="view() === 'table'" (change)="view.set('table')" /><qd-icon name="table" />Table</label>
            </div>
          </fieldset>
        </div>
      </div>

      @if (teachingWithGrades().length) {
        <div class="gp__now">
          <span class="gp__now-lbl">Teaching in {{ termLabel() }}:</span>
          @for (t of teachingWithGrades(); track t) {
            <button type="button" class="qd-chip" [attr.aria-pressed]="who() === t" (click)="pick(who() === t ? '' : t)">
              <qd-icon class="qd-chip__check" name="check" />{{ name(t) }}
            </button>
          }
        </div>
      }

      <qd-grade-chart [summary]="shown()" [compare]="who() ? overall() : null" [view]="view()" />
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--qd-space-4);
    }
    .gp__top {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: var(--qd-space-4) var(--qd-space-6);
    }
    .gp__gpa {
      display: flex;
      align-items: flex-end;
      gap: var(--qd-space-3);
    }
    .gp__num {
      font-family: var(--qd-font-display);
      font-size: var(--qd-text-3xl);
      font-weight: 800;
      line-height: 0.9;
      letter-spacing: -0.03em;
    }
    .gp__lbl {
      display: grid;
      font-weight: 650;
    }
    .gp__vs {
      font-weight: 500;
      font-size: var(--qd-text-sm);
      color: var(--qd-ink-soft);
    }
    .gp__controls {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: var(--qd-space-4);
      .qd-select {
        min-width: min(100%, 17rem);
      }
    }
    .gp__now {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--qd-space-2);
    }
    .gp__now-lbl {
      font-size: var(--qd-text-sm);
      font-weight: 650;
    }
  `,
})
export class GradePanel {
  private readonly announcer = inject(Announcer);

  /** One row per instructor (aggregateByOffering). */
  readonly rows = input.required<readonly ApiGradeRow[]>();
  /** The course as a whole (aggregateByCourse), for totals and the +/- aware GPA. */
  readonly course = input<ApiGradeRow | null>(null);
  /** WebSoc names of instructors teaching the selected term. */
  readonly teaching = input<readonly string[]>([]);
  readonly termLabel = input('this term');

  protected readonly view = signal<'chart' | 'table'>('chart');
  /** Selected instructor; resets when the course changes. */
  protected readonly who = linkedSignal({ source: this.rows, computation: () => '' });

  protected readonly instructors = computed(() => byInstructor(this.rows()));
  protected readonly overall = computed<GradeSummary>(() => {
    const c = this.course();
    return c ? summarize([c], 'All instructors') : summarize(this.rows(), 'All instructors');
  });
  protected readonly shown = computed(
    () => this.instructors().find((i) => i.label === this.who()) ?? this.overall(),
  );
  protected readonly teachingWithGrades = computed(() => {
    const known = new Set(this.instructors().map((i) => i.label));
    return this.teaching().filter((t) => known.has(t));
  });

  protected count = formatCount;
  protected name = instructorDisplay;

  protected teachingNow(label: string): boolean {
    return this.teaching().includes(label);
  }

  protected value(event: Event): string {
    return (event.target as HTMLSelectElement).value;
  }

  protected pick(label: string): void {
    this.who.set(label);
    const s = this.shown();
    this.announcer.announce(`${label ? instructorDisplay(label) : 'All instructors'}. ${gradeSentence(s)}`);
  }
}
