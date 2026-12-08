import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'qd-site-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <footer class="foot">
      <div class="qd-wrap foot__inner">
        <p>
          Course data from
          <a href="https://docs.icssc.club/docs/developer/anteaterapi" rel="noopener">Anteater API</a>
          by ICS Student Council. Seats change all the time, so WebReg has the final word.
        </p>
        <p>
          Your plans are saved only in this browser. Quarterdeck is a student project for
          IN4MTX 133 and isn't affiliated with UC Irvine.
          <a routerLink="/about">About and accessibility</a>
        </p>
      </div>
    </footer>
  `,
  styles: `
    .foot {
      margin-top: var(--qd-space-8);
      border-top: var(--qd-rule) dashed var(--qd-ink);
      background: var(--qd-paper-tint);
      font-size: var(--qd-text-sm);
      color: var(--qd-ink-soft);
    }
    .foot__inner {
      display: grid;
      gap: var(--qd-space-2);
      padding-block: var(--qd-space-5) var(--qd-space-6);
    }
  `,
})
export class SiteFooter {}
