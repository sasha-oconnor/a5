import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'qd-not-found-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <div class="qd-wrap">
      <header class="qd-page-head">
        <h1 tabindex="-1">We couldn't find that page</h1>
        <p class="qd-lede">
          The link may be old or mistyped. Your plans are safe; they're saved in this browser.
        </p>
      </header>
      <div class="qd-cluster">
        <a class="qd-btn qd-btn--primary" routerLink="/">Find classes</a>
        <a class="qd-btn" routerLink="/plan">Open My quarter</a>
      </div>
    </div>
  `,
})
export class NotFoundPage {}
