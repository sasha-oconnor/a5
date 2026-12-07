import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DAY_LONG, DAY_SHORT, formatTimeRange, spokenTimeRange } from '../../domain/schedule';
import { type WeekItem, type WeekLayout, hourLabel } from '../../domain/week';
import { joinNames } from '../../shared/section-row';
import { Icon } from '../../shared/icon';

/**
 * The plan's week, built as one ordered list per day, so a screen reader hears it day by day
 * in time order. Wide screens can lay the lists out as a time grid (overlaps side by side,
 * hatched); narrow ones always get the day-by-day list. Styles live in styles/_week.scss.
 */
@Component({
  selector: 'qd-week-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: {
    class: 'wk',
    '[class.wk--grid]': "layout() === 'grid'",
    '[style.--wk-start]': 'week().start',
    '[style.--wk-end]': 'week().end',
    '[style.--wk-cols]': 'columns()',
  },
  template: `
    @if (layout() === 'grid') {
      <div class="wk__hours" aria-hidden="true">
        @for (h of hours(); track h) {
          <span [style.--h]="h">{{ label(h) }}</span>
        }
      </div>
    }
    @for (d of week().days; track d.day) {
      <div class="wk__day">
        <h3 class="wk__name" [id]="'wk-' + d.day">
          <span class="wk__short" aria-hidden="true">{{ short[d.day] }}</span><span class="wk__long">{{ long[d.day] }}</span>
        </h3>
        @if (d.items.length) {
          <ol class="wk__list" role="list" [attr.aria-labelledby]="'wk-' + d.day">
            @for (i of d.items; track i.id) {
              <li
                class="wk__item"
                [class.wk__item--clash]="i.overlaps.length"
                [class.qd-hatch]="i.overlaps.length"
                [style.--s]="i.start"
                [style.--e]="i.end"
                [style.--lane]="i.lane"
                [style.--lanes]="i.lanes"
                [style.--qd-copy]="copy(i)"
              >
                <span class="wk__time"
                  ><span class="wk__t-long" aria-hidden="true">{{ time(i) }}</span
                  ><span class="wk__t-short" aria-hidden="true">{{ clock(i) }}</span
                  ><span class="visually-hidden">{{ spoken(i) }}, </span></span
                >
                <span class="wk__what">
                  <span class="wk__course"
                    >@if (i.overlaps.length) {<qd-icon class="wk__mark" name="alert" />}<span class="wk__dept"
                      >{{ i.dept }}&#32;</span
                    >{{ i.number }}</span
                  >
                  <span class="wk__where"
                    ><span class="wk__part">{{ i.part }}</span>
                    @if (i.rooms.length) {
                      <span class="wk__room"><span class="visually-hidden">in </span>{{ i.rooms.join(', ') }}</span>
                    }</span
                  >
                </span>
                @if (i.overlaps.length) {
                  <span class="wk__clash">
                    <qd-icon name="alert" /><span class="wk__clash-text">Overlaps {{ join(i.overlaps) }}</span>
                  </span>
                }
              </li>
            }
          </ol>
        } @else {
          <p class="wk__free">No classes</p>
        }
      </div>
    }
  `,
})
export class WeekGrid {
  readonly week = input.required<WeekLayout>();
  readonly layout = input<'grid' | 'list'>('grid');

  /** Days with side-by-side clashes get room for every lane; days off get a narrow column. */
  protected readonly columns = computed(() =>
    this.week()
      .days.map((d) =>
        d.items.length ? `minmax(0, ${Math.max(...d.items.map((i) => i.lanes))}fr)` : 'minmax(4.5rem, 0.5fr)',
      )
      .join(' '),
  );

  protected readonly hours = computed(() => {
    const { start, end } = this.week();
    const out: number[] = [];
    for (let h = start; h < end; h += 60) out.push(h);
    return out;
  });

  protected readonly short = DAY_SHORT;
  protected readonly long = DAY_LONG;
  protected label = hourLabel;
  protected join = joinNames;

  protected time(i: WeekItem): string {
    return formatTimeRange(i.start, i.end);
  }

  /** "3:00–3:50", for blocks too narrow for am/pm (the hour labels beside the grid carry it). */
  protected clock(i: WeekItem): string {
    return formatTimeRange(i.start, i.end).replace(/ (am|pm)/g, '');
  }

  protected spoken(i: WeekItem): string {
    return spokenTimeRange(i.start, i.end);
  }

  protected copy(i: WeekItem): string {
    return `var(--qd-copy-${i.colorIndex})`;
  }
}
