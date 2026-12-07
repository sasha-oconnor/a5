import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { Fit } from '../core/state/plan-store';
import { Icon, type IconName } from './icon';

/** How a section sits with the open plan, stamped: Fits, Conflicts, or In Plan A. */
@Component({
  selector: 'qd-fit-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: {
    class: 'qd-stamp',
    '[class.qd-stamp--ok]': "kind() === 'fits'",
    '[class.qd-stamp--bad]': "kind() === 'conflicts'",
  },
  template: `<qd-icon [name]="look().icon" />{{ look().label }}`,
})
export class FitBadge {
  readonly kind = input.required<Fit['kind']>();
  readonly planName = input('your plan');

  protected readonly look = computed((): { icon: IconName; label: string } => {
    switch (this.kind()) {
      case 'in-plan':
        return { icon: 'ticket', label: `In ${this.planName()}` };
      case 'conflicts':
        return { icon: 'alert', label: 'Conflicts' };
      default:
        return { icon: 'check', label: 'Fits' };
    }
  });
}
