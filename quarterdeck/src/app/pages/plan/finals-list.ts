import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { formatDate, formatTimeRange, spokenTimeRange } from '../../domain/schedule';
import type { FinalItem } from '../../domain/week';
import { Icon } from '../../shared/icon';
import { joinNames } from '../../shared/section-row';

/** Finals week for the open plan: one line per course, soonest first, clashes hatched. */
@Component({
  selector: 'qd-finals-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <ol class="fl" role="list">
      @for (f of finals(); track f.courseId) {
        <li class="fl__item" [class.fl__item--clash]="f.clashes.length" [class.qd-hatch]="f.clashes.length">
          <span class="fl__when">
            @if (f.kind === 'scheduled' && f.date && f.start !== undefined && f.end !== undefined) {
              <span class="fl__pair" aria-hidden="true"
                ><span class="fl__date">{{ date(f.date) }}</span><span class="fl__time">{{ time(f.start, f.end) }}</span></span
              ><span class="visually-hidden">{{ date(f.date, 'long') }}, {{ spoken(f.start, f.end) }}: </span>
            } @else if (f.kind === 'tba') {
              <span class="fl__date">Time to be announced<span class="visually-hidden">: </span></span>
            } @else {
              <span class="fl__date">No final listed<span class="visually-hidden">: </span></span>
            }
          </span>
          <span class="fl__what">
            <span class="fl__course" [style.--qd-copy]="'var(--qd-copy-' + f.colorIndex + ')'">{{ f.course }}</span>
            @if (f.rooms.length) {
              <span class="fl__room"><span class="visually-hidden">in </span>{{ f.rooms.join(', ') }}</span>
            }
          </span>
          @if (f.clashes.length) {
            <span class="fl__note"><qd-icon name="alert" />Same time as the {{ join(f.clashes) }} final</span>
          }
        </li>
      }
    </ol>
  `,
  styles: `
    .fl {
      display: grid;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .fl__item {
      display: grid;
      gap: 0.2rem;
      padding: var(--qd-space-3) 0;
      border-top: 1px dashed var(--qd-ink-soft);
      &:first-child {
        border-top: 0;
        padding-top: 0;
      }
    }
    .fl__item--clash {
      padding-inline: var(--qd-space-2);
      border-radius: var(--qd-radius-sm);
    }
    .fl__when {
      font-size: var(--qd-text-sm);
    }
    .fl__pair {
      display: flex;
      flex-wrap: wrap;
      gap: 0 0.75em;
      font-family: var(--qd-font-mono);
      font-variant-numeric: tabular-nums;
    }
    .fl__date {
      font-weight: 600;
    }
    .fl__what {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--qd-space-1) var(--qd-space-3);
    }
    .fl__course {
      padding: 0 0.35em;
      border: var(--qd-rule) solid var(--qd-ink);
      border-radius: 3px;
      background: var(--qd-copy);
      font-family: var(--qd-font-display);
      font-size: var(--qd-text-sm);
      font-weight: 750;
    }
    .fl__room {
      font-family: var(--qd-font-mono);
      font-size: var(--qd-text-xs);
    }
    .fl__note {
      display: flex;
      gap: 0.35em;
      align-items: center;
      font-size: var(--qd-text-xs);
      font-weight: 700;
      qd-icon {
        color: var(--qd-bad);
      }
      svg {
        width: 1.1em;
        height: 1.1em;
        flex: none;
      }
    }
  `,
})
export class FinalsList {
  readonly finals = input.required<readonly FinalItem[]>();

  protected date = formatDate;
  protected time = formatTimeRange;
  protected spoken = spokenTimeRange;
  protected join = joinNames;
}
