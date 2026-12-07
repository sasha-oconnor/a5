import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { ApiTermCalendar } from '../../core/api/anteater.types';
import type { Loadable } from '../../core/api/loadable';
import { holidayListFor } from '../../domain/holidays';
import { formatDate } from '../../domain/schedule';
import { AsyncState } from '../../shared/async-state';
import { Attribution } from '../../shared/attribution';

const REGISTRAR = 'https://reg.uci.edu/calendars/quarterly/2026-2027/quarterly26-27.html';

/** The term's calendar: first and last day of classes, holidays, and finals week. */
@Component({
  selector: 'qd-key-dates',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AsyncState, Attribution],
  template: `
    @switch (state().status) {
      @case ('ready') {
        @if (state().value; as c) {
          <dl class="kd">
            <div>
              <dt>Classes begin</dt>
              <dd>{{ date(c.instructionStart) }}</dd>
            </div>
            @for (h of holidays(); track h.date) {
              <div>
                <dt>No classes</dt>
                <dd>{{ date(h.date) }}, {{ h.name }}</dd>
              </div>
            }
            <div>
              <dt>Last day of classes</dt>
              <dd>{{ date(c.instructionEnd) }}</dd>
            </div>
            <div>
              <dt>Finals</dt>
              <dd>{{ date(c.finalsStart) }} to {{ date(c.finalsEnd) }}</dd>
            </div>
          </dl>
          <p class="kd__src">
            <qd-attribution />
            @if (holidays().length) {
              <span>Holidays from the <a [href]="registrar">UCI Registrar</a></span>
            } @else {
              <span>Holidays for this term aren't in Quarterdeck yet, so check the <a [href]="registrar">Registrar's calendar</a>.</span>
            }
          </p>
        }
      }
      @default {
        <qd-async-state [status]="state().status" [error]="state().error" what="key dates" (retry)="retry.emit()" />
      }
    }
  `,
  styles: `
    .kd {
      display: grid;
      gap: var(--qd-space-2);
      div {
        display: grid;
        grid-template-columns: minmax(7.5rem, auto) 1fr;
        gap: var(--qd-space-3);
        align-items: baseline;
      }
      dt {
        font-family: var(--qd-font-display);
        font-size: var(--qd-text-sm);
        font-weight: 700;
      }
      dd {
        margin: 0;
        font-size: var(--qd-text-sm);
      }
    }
    .kd__src {
      display: grid;
      gap: var(--qd-space-1);
      margin-top: var(--qd-space-3);
      font-size: var(--qd-text-xs);
      color: var(--qd-ink-soft);
    }
  `,
})
export class KeyDates {
  readonly state = input.required<Loadable<ApiTermCalendar>>();
  readonly termKey = input.required<string>();
  readonly retry = output<void>();

  protected readonly registrar = REGISTRAR;
  protected readonly holidays = computed(() => holidayListFor(this.termKey()));
  protected date = formatDate;
}
