import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'qd-course-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="qd-wrap">
      <header class="qd-page-head">
        <h1 tabindex="-1">Course</h1>
      </header>
    </div>
  `,
})
export class CoursePage {}
