import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { SectionStatus } from '../domain/types';
import { STATUS_LABEL } from '../domain/websoc';
import { Icon, type IconName } from './icon';

const TONE: Record<SectionStatus, { tone: string; icon: IconName }> = {
  open: { tone: 'ok', icon: 'check' },
  waitlist: { tone: 'warn', icon: 'clock' },
  full: { tone: 'bad', icon: 'x' },
  newonly: { tone: 'info', icon: 'info' },
  unknown: { tone: 'plain', icon: 'info' },
};

/** Enrollment status as a rubber stamp. WebSoc's "Waitl" and "NewOnly" are spelled out. */
@Component({
  selector: 'qd-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: {
    class: 'qd-stamp',
    '[class.qd-stamp--ok]': "look().tone === 'ok'",
    '[class.qd-stamp--warn]': "look().tone === 'warn'",
    '[class.qd-stamp--bad]': "look().tone === 'bad'",
    '[class.qd-stamp--plain]': "look().tone === 'plain'",
  },
  template: `<qd-icon [name]="look().icon" />{{ look().label }}`,
})
export class StatusBadge {
  readonly status = input.required<SectionStatus>();
  readonly cancelled = input(false);

  protected readonly look = computed(() =>
    this.cancelled()
      ? { tone: 'bad', icon: 'x' as IconName, label: 'Cancelled' }
      : { ...TONE[this.status()], label: STATUS_LABEL[this.status()] },
  );
}
