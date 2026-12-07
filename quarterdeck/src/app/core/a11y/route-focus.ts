import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

/**
 * Single-page apps don't move focus when the "page" changes, so a screen reader user hears
 * nothing and a keyboard user keeps tabbing through the old page's position. After every
 * navigation to a different path, this moves focus to the new page's <h1> (which screen
 * readers then read aloud). Query-only changes (a new search) keep focus where it is.
 */
@Injectable({ providedIn: 'root' })
export class RouteFocus {
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private lastPath: string | null = null;

  start(): void {
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((e) => {
        const path = e.urlAfterRedirects.split(/[?#]/)[0];
        const first = this.lastPath === null;
        const changed = path !== this.lastPath;
        this.lastPath = path;
        if (!first && changed) this.focusHeading();
      });
  }

  /** Focus the main heading once the new page has rendered (lazy pages can take a frame or two). */
  focusHeading(attempt = 0): void {
    const win = this.document.defaultView;
    if (!win) return;
    win.requestAnimationFrame(() => {
      const h1 = this.document.querySelector<HTMLElement>('main h1');
      if (h1) {
        if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
        h1.focus({ preventScroll: false });
      } else if (attempt < 20) {
        this.focusHeading(attempt + 1);
      }
    });
  }
}
