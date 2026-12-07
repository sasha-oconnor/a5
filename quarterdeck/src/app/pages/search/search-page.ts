import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'qd-search-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="qd-wrap">
      <header class="qd-page-head">
        <h1 tabindex="-1">Find classes</h1>
      </header>
    </div>
  `,
})
export class SearchPage {}
