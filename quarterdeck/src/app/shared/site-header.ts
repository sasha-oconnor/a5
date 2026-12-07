import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { type IsActiveMatchOptions, RouterLink, RouterLinkActive } from '@angular/router';
import { PlanStore } from '../core/state/plan-store';
import { TermPicker } from './term-picker';

@Component({
  selector: 'qd-site-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, TermPicker],
  template: `
    <header class="bar qd-on-blue">
      <div class="qd-wrap bar__inner">
        <a class="wordmark" routerLink="/">
          <svg class="wordmark__mark" viewBox="0 0 40 28" aria-hidden="true" focusable="false">
            <path
              class="copy"
              d="M6 6h32v6.2a3.6 3.6 0 0 0 0 7.2V26H6v-6.6a3.6 3.6 0 0 0 0-7.2z"
            />
            <path
              class="top"
              d="M2 2h32v6.2a3.6 3.6 0 0 0 0 7.2V22H2v-6.6a3.6 3.6 0 0 0 0-7.2z"
            />
            <path class="perf" d="M24 4.5v15" />
          </svg>
          <span>Quarterdeck</span>
        </a>

        <qd-term-picker class="bar__term" />

        <nav class="nav" aria-label="Main">
          <ul role="list">
            <li>
              <a
                routerLink="/"
                routerLinkActive="is-active"
                [routerLinkActiveOptions]="homeActive"
                ariaCurrentWhenActive="page"
                >Find classes</a
              >
            </li>
            <li>
              <a routerLink="/plan" routerLinkActive="is-active" ariaCurrentWhenActive="page"
                >My quarter
                @if (units(); as u) {
                  <span class="qd-count"
                    ><span class="visually-hidden">, </span>{{ u.value }}<span class="count__word"> {{ u.word }}</span
                    ><span class="visually-hidden"> planned</span></span
                  >
                }
              </a>
            </li>
            <li>
              <a routerLink="/about" routerLinkActive="is-active" ariaCurrentWhenActive="page">About</a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  `,
  styles: `
    .bar {
      background: var(--qd-blue);
      color: #fff;
      border-bottom: var(--qd-rule) solid var(--qd-ink);
    }
    .bar__inner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--qd-space-3) var(--qd-space-5);
      padding-block: var(--qd-space-3);
    }
    .bar__term {
      order: 2;
    }
    .nav {
      order: 3;
    }
    .wordmark {
      display: inline-flex;
      align-items: center;
      gap: 0.6rem;
      min-height: var(--qd-target);
      margin-right: auto;
      color: #fff;
      font-family: var(--qd-font-display);
      font-size: 1.5rem;
      font-weight: 800;
      letter-spacing: -0.03em;
      text-decoration: none;
    }
    .wordmark:hover {
      color: #fff;
    }
    .wordmark__mark {
      width: 2.35rem;
      height: auto;
      .copy {
        fill: var(--qd-paper);
        stroke: var(--qd-ink);
        stroke-width: 2;
      }
      .top {
        fill: var(--qd-gold);
        stroke: var(--qd-ink);
        stroke-width: 2;
      }
      .perf {
        stroke: var(--qd-ink);
        stroke-width: 2;
        stroke-dasharray: 3 2.4;
      }
    }
    .nav ul {
      display: flex;
      flex-wrap: wrap;
      gap: var(--qd-space-2);
      margin: 0;
    }
    .nav a {
      display: inline-flex;
      align-items: center;
      gap: var(--qd-space-2);
      min-height: var(--qd-target);
      padding: 0.35rem 0.9rem;
      border: var(--qd-rule) solid transparent;
      border-radius: var(--qd-radius-sm);
      color: #fff;
      font-family: var(--qd-font-display);
      font-size: var(--qd-text-sm);
      font-weight: 650;
      text-decoration: none;
      white-space: nowrap;
    }
    .nav a:hover {
      text-decoration: underline;
      text-decoration-thickness: 2px;
      text-underline-offset: 0.25em;
    }
    .nav a.is-active {
      background: var(--qd-gold);
      border-color: var(--qd-ink);
      color: var(--qd-ink);
      box-shadow: 3px 3px 0 0 var(--qd-ink);
    }
    .qd-count {
      margin-left: 0.15rem;
    }
    /* Phones: three equal tabs that may wrap, never scroll; the unit count gets its own line. */
    @media (max-width: 39.99rem) {
      .nav {
        flex: 1 1 100%;
      }
      .nav ul {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: var(--qd-space-1);
      }
      .nav a {
        flex-direction: column;
        justify-content: center;
        gap: 0.15rem;
        height: 100%;
        padding-inline: 0.3rem;
        line-height: 1.15;
        text-align: center;
        white-space: normal;
      }
      .qd-count {
        margin-left: 0;
      }
    }
  `,
})
export class SiteHeader {
  private readonly store = inject(PlanStore);

  /** "Find classes" stays marked while a search is in the URL (?dept=...). */
  protected readonly homeActive: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'ignored',
    matrixParams: 'ignored',
    fragment: 'ignored',
  };

  /** Units in the open plan ("12", "12–16"), once it has anything in it. */
  protected readonly units = computed(() => {
    if (!this.store.liveSections().length) return null;
    const [value, word] = this.store.unitsLabel().split(' ');
    return { value, word };
  });
}
