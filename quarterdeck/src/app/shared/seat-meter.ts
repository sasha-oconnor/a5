import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { Section } from '../domain/types';
import { seatsLeft } from '../domain/websoc';

/** Seats left as text ("12 of 150 left") with a small bar for a quick visual read. */
@Component({
  selector: 'qd-seat-meter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'qd-meter',
    '[class.qd-meter--low]': "tone() === 'low'",
    '[class.qd-meter--none]': "tone() === 'none'",
  },
  template: `
    @if (section().max > 0) {
      <span class="qd-meter__bar" aria-hidden="true"><span class="qd-meter__fill" [style.width.%]="taken()"></span></span>
      <span class="qd-meter__text">{{ left() }} of {{ section().max }}<span class="visually-hidden"> seats</span> left</span>
    } @else {
      <span class="qd-meter__text qd-meter__text--none">No seat limit listed</span>
    }
    @if (waitlist(); as w) {
      <span class="qd-meter__text">{{ w }} on waitlist</span>
    }
  `,
})
export class SeatMeter {
  readonly section = input.required<Pick<Section, 'max' | 'enrolled' | 'waitlist'>>();

  protected readonly left = computed(() => seatsLeft(this.section()));
  protected readonly taken = computed(() => {
    const s = this.section();
    return s.max > 0 ? Math.min(100, Math.round((s.enrolled / s.max) * 100)) : 0;
  });
  protected readonly tone = computed(() => {
    const s = this.section();
    if (s.max <= 0) return 'plain';
    const left = this.left();
    if (left === 0) return 'none';
    return left / s.max <= 0.1 ? 'low' : 'plain';
  });
  protected readonly waitlist = computed(() => {
    const w = this.section().waitlist;
    return w && w > 0 ? w : null;
  });
}
