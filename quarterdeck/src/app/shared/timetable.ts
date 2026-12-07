import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { Offering, Section } from '../domain/types';
import { SectionRow } from './section-row';

/**
 * A course's sections as a printed timetable. On wide cards the column labels and every row
 * share one grid; on narrow ones each row stacks. The labels are visual only: each row says
 * what each value is in its own text, so screen readers get a plain list.
 */
@Component({
  selector: 'qd-timetable',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SectionRow],
  host: { class: 'qd-tt' },
  template: `
    <div class="qd-tt__head" aria-hidden="true">
      <span>Section</span><span>Instructor</span><span>Days, time, place</span><span>Seats</span><span>Status</span><span>Your plan</span>
    </div>
    <ul class="qd-tt__rows" role="list" [attr.aria-label]="label()">
      @for (s of sections(); track s.code) {
        <li qd-section-row [offering]="offering()" [section]="s" [showCourse]="showCourse()" [context]="context()"></li>
      }
    </ul>
  `,
})
export class Timetable {
  readonly offering = input.required<Offering>();
  /** The sections to list: all of the offering's, or the ones left after refiners. */
  readonly sections = input.required<readonly Section[]>();
  readonly showCourse = input(false);
  readonly context = input<'browse' | 'plan'>('browse');

  protected readonly label = computed(() => `${this.offering().dept} ${this.offering().number} sections`);
}
