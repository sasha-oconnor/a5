import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Injectable, inject } from '@angular/core';

/**
 * Speaks short status updates to screen readers through one polite live region.
 * Rapid updates (typing, toggling refiners) are debounced so only the last message is read.
 */
@Injectable({ providedIn: 'root' })
export class Announcer {
  private readonly live = inject(LiveAnnouncer);
  private timer: ReturnType<typeof setTimeout> | undefined;

  announce(message: string, politeness: 'polite' | 'assertive' = 'polite', delayMs = 250): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.live.announce(message, politeness), delayMs);
  }

  /** For results of an explicit action (add, remove, export): no debounce. */
  now(message: string, politeness: 'polite' | 'assertive' = 'polite'): void {
    clearTimeout(this.timer);
    void this.live.announce(message, politeness);
  }
}
