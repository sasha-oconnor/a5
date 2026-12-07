import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { ApiError } from '../core/api/api-error';
import { Icon } from './icon';

/**
 * Loading and error states for anything fetched from the API, so every page fails the same,
 * friendly way: ruled skeleton tickets while loading; a plain-language error with Try again.
 */
@Component({
  selector: 'qd-async-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    @if (status() === 'loading') {
      <div class="qd-skeleton" aria-hidden="true">
        @for (t of tickets; track t) {
          <div class="qd-ticket qd-ticket--flat sk">
            <span class="qd-skeleton__line" style="width: 9rem"></span>
            <span class="qd-skeleton__line sk__title"></span>
            @for (l of lines; track l) {
              <span class="qd-skeleton__line" [style.width.%]="l"></span>
            }
          </div>
        }
      </div>
      <p class="visually-hidden">Loading {{ what() }}.</p>
    } @else if (status() === 'error') {
      <div class="qd-ticket qd-ticket--flat err" role="alert">
        <h3 class="err__title"><qd-icon name="alert" /> Couldn't load {{ what() }}</h3>
        <p>{{ error()?.advice ?? 'Something went wrong. Try again in a moment.' }}</p>
        @if (error()?.kind !== 'invalid' && error()?.kind !== 'not-found') {
          <button type="button" class="qd-btn" (click)="retry.emit()">
            <qd-icon name="refresh" /> Try again
          </button>
        }
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    .sk {
      border-color: var(--qd-ground-deep);
    }
    .sk__title {
      width: 60%;
      height: 1.5rem;
    }
    .err {
      display: grid;
      gap: var(--qd-space-3);
      justify-items: start;
      border-color: var(--qd-bad);
    }
    .err__title {
      display: flex;
      align-items: center;
      gap: var(--qd-space-2);
      color: var(--qd-bad);
    }
  `,
})
export class AsyncState {
  readonly status = input.required<'idle' | 'loading' | 'ready' | 'error'>();
  readonly error = input<ApiError | null>(null);
  /** Plain noun for messages: "classes", "this course". */
  readonly what = input('results');
  readonly retry = output<void>();

  protected readonly tickets = [0, 1, 2];
  protected readonly lines = [92, 78, 85];
}
