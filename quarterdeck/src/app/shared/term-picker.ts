import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Announcer } from '../core/a11y/announcer';
import { TermState } from '../core/state/term-state';
import { type Term, termKey, termLabel } from '../domain/types';

/** The quarter the whole app is planning. Searches, plans, and calendars all follow it. */
@Component({
  selector: 'qd-term-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label class="term__label" for="qd-term">Term</label>
    <select id="qd-term" class="qd-select term__select" (change)="pick($event)">
      @for (t of state.terms(); track key(t)) {
        <option [value]="key(t)" [selected]="key(t) === state.key()">{{ label(t) }}</option>
      }
    </select>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: var(--qd-space-2);
    }
    .term__label {
      font-family: var(--qd-font-display);
      font-size: var(--qd-text-sm);
      font-weight: 650;
      color: #fff;
    }
    .term__select {
      width: auto;
      min-width: 10.5rem;
      font-family: var(--qd-font-display);
      font-size: var(--qd-text-sm);
      font-weight: 650;
      box-shadow: 3px 3px 0 0 var(--qd-ink);
    }
  `,
})
export class TermPicker {
  protected readonly state = inject(TermState);
  private readonly announcer = inject(Announcer);

  protected key = termKey;
  protected label = (t: Term) => termLabel(t);

  protected pick(event: Event): void {
    const key = (event.target as HTMLSelectElement).value;
    if (this.state.selectKey(key)) this.announcer.now(`Planning ${this.state.label()}.`);
  }
}
