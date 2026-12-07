import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'qd-plan-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="qd-wrap">
      <header class="qd-page-head">
        <h1 tabindex="-1">My quarter</h1>
      </header>
    </div>
  `,
})
export class PlanPage {}
