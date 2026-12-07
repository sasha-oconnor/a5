import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { type GradeSummary, LETTERS, formatCount, gradeSentence, letterPercents } from '../domain/grades';

interface Bar {
  key: string;
  label: string;
  count: number;
  pct: number;
  height: number;
  compare: number | null;
  compareHeight: number | null;
}

/** Percent of passes and no-passes, for courses graded only Pass/No Pass. */
function passPercents(s: GradeSummary): { p: number; np: number } {
  const n = s.p + s.np;
  return n ? { p: Math.round((s.p / n) * 100), np: Math.round((s.np / n) * 100) } : { p: 0, np: 0 };
}

/**
 * Grade distribution as bars, with an optional dashed marker per bar for a comparison (all
 * instructors). The bars are decoration for sighted readers: the caption says the same thing
 * in one sentence, and the table view lists every number.
 */
@Component({
  selector: 'qd-grade-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure class="gc">
      @if (view() === 'chart') {
        @if (bars().length) {
          <div class="gc__plot" aria-hidden="true" [style.--gc-cols]="bars().length">
            @for (b of bars(); track b.key) {
              <div class="gc__col">
                <span class="gc__pct">{{ b.pct }}%</span>
                <div class="gc__slot">
                  <div class="gc__bar" [style.height.%]="b.height"></div>
                  @if (b.compareHeight !== null) {
                    <div class="gc__mark" [style.bottom.%]="b.compareHeight"></div>
                  }
                </div>
                <span class="gc__letter">{{ b.label }}</span>
              </div>
            }
          </div>
          @if (compare(); as c) {
            <p class="gc__legend" aria-hidden="true"><span class="gc__swatch"></span>Dashed line: {{ c.label }}</p>
          }
        }
      } @else {
        <table class="gc__table">
          <caption class="visually-hidden">Grades: {{ summary().label }}</caption>
          <thead>
            <tr>
              <th scope="col">Grade</th>
              <th scope="col">Students</th>
              <th scope="col">Share</th>
              @if (compare(); as c) {
                <th scope="col">Share, {{ c.label }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (b of bars(); track b.key) {
              <tr>
                <th scope="row">{{ b.label }}</th>
                <td>{{ format(b.count) }}</td>
                <td>{{ b.pct }}%</td>
                @if (compare()) {
                  <td>{{ b.compare }}%</td>
                }
              </tr>
            }
            @for (r of extras(); track r.label) {
              <tr>
                <th scope="row">{{ r.label }}</th>
                <td>{{ format(r.count) }}</td>
                <td></td>
                @if (compare()) {
                  <td></td>
                }
              </tr>
            }
          </tbody>
        </table>
      }
      <figcaption class="gc__caption">{{ sentence() }}</figcaption>
    </figure>
  `,
  styles: `
    :host {
      display: block;
    }
    .gc {
      display: grid;
      gap: var(--qd-space-3);
      margin: 0;
    }
    .gc__plot {
      display: grid;
      grid-template-columns: repeat(var(--gc-cols, 5), minmax(0, 1fr));
      gap: var(--qd-space-3);
      max-width: 30rem;
      padding-bottom: var(--qd-space-1);
      border-bottom: var(--qd-rule) solid var(--qd-ink);
    }
    .gc__col {
      display: grid;
      grid-template-rows: auto 9.5rem auto;
      justify-items: center;
      gap: var(--qd-space-1);
    }
    .gc__pct {
      font-family: var(--qd-font-mono);
      font-size: var(--qd-text-xs);
      font-weight: 600;
    }
    .gc__slot {
      position: relative;
      width: 100%;
      max-width: 3.25rem;
    }
    .gc__bar {
      position: absolute;
      inset: auto 0 0;
      min-height: 2px;
      border: var(--qd-rule) solid var(--qd-ink);
      border-bottom: 0;
      border-radius: 3px 3px 0 0;
      background: var(--qd-blue);
    }
    .gc__mark {
      position: absolute;
      left: -0.3rem;
      right: -0.3rem;
      border-top: 3px dashed var(--qd-ink);
    }
    .gc__letter {
      font-family: var(--qd-font-display);
      font-weight: 750;
      font-size: var(--qd-text-lg);
    }
    .gc__legend {
      display: flex;
      align-items: center;
      gap: var(--qd-space-2);
      font-size: var(--qd-text-xs);
      color: var(--qd-ink-soft);
    }
    .gc__swatch {
      width: 1.75rem;
      border-top: 3px dashed var(--qd-ink);
    }
    .gc__caption {
      max-width: var(--qd-measure);
      font-size: var(--qd-text-sm);
    }
    .gc__table {
      width: 100%;
      max-width: 34rem;
      font-size: var(--qd-text-sm);
      th,
      td {
        padding: 0.45rem 0.75rem;
        border-bottom: 1px solid var(--qd-ground-deep);
        text-align: right;
      }
      th:first-child {
        text-align: left;
      }
      thead th {
        border-bottom: var(--qd-rule) solid var(--qd-ink);
        font-family: var(--qd-font-display);
        font-size: var(--qd-text-xs);
        vertical-align: bottom;
      }
      td {
        font-family: var(--qd-font-mono);
      }
    }
    @media (forced-colors: active) {
      .gc__bar {
        background: CanvasText;
        forced-color-adjust: none;
      }
    }
  `,
})
export class GradeChart {
  readonly summary = input.required<GradeSummary>();
  readonly compare = input<GradeSummary | null>(null);
  readonly view = input<'chart' | 'table'>('chart');

  protected readonly sentence = computed(() => gradeSentence(this.summary()));
  protected readonly format = formatCount;

  protected readonly bars = computed<Bar[]>(() => {
    const s = this.summary();
    const c = this.compare();
    let rows: { key: string; label: string; count: number; pct: number; compare: number | null }[];
    if (s.letterTotal > 0) {
      const pct = letterPercents(s);
      const cmp = c && c.letterTotal > 0 ? letterPercents(c) : null;
      rows = LETTERS.map((k) => ({ key: k, label: k.toUpperCase(), count: s[k], pct: pct[k], compare: cmp ? cmp[k] : null }));
    } else if (s.p + s.np > 0) {
      const pct = passPercents(s);
      const cmp = c && c.p + c.np > 0 ? passPercents(c) : null;
      rows = [
        { key: 'p', label: 'Pass', count: s.p, pct: pct.p, compare: cmp ? cmp.p : null },
        { key: 'np', label: 'No pass', count: s.np, pct: pct.np, compare: cmp ? cmp.np : null },
      ];
    } else {
      return [];
    }
    // Scale to the tallest bar (rounded up to 10%) so small differences stay visible.
    const top = Math.max(10, Math.ceil(Math.max(...rows.map((r) => Math.max(r.pct, r.compare ?? 0))) / 10) * 10);
    return rows.map((r) => ({
      ...r,
      height: (r.pct / top) * 100,
      compareHeight: r.compare === null ? null : (r.compare / top) * 100,
    }));
  });

  /** Outcomes that aren't on the chart: P/NP in a letter-graded course, and withdrawals. */
  protected readonly extras = computed(() => {
    const s = this.summary();
    const out: { label: string; count: number }[] = [];
    if (s.letterTotal > 0) {
      if (s.p) out.push({ label: 'Pass', count: s.p });
      if (s.np) out.push({ label: 'No pass', count: s.np });
    }
    if (s.w) out.push({ label: 'Withdrew', count: s.w });
    return out;
  });
}
