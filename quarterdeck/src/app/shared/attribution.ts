import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * The credit line Anteater API's attribution policy asks for wherever its data is shown:
 * "Data from Anteater API" (or "Courses from Anteater API"), linked to the project page.
 */
@Component({
  selector: 'qd-attribution',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'qd-attrib' },
  template: `{{ kind() === 'courses' ? 'Courses' : 'Data' }} from
    <a href="https://docs.icssc.club/docs/developer/anteaterapi" rel="noopener">Anteater API</a>`,
})
export class Attribution {
  readonly kind = input<'data' | 'courses'>('data');
}
