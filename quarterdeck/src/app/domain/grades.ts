import type { ApiGradeRow } from '../core/api/anteater.types';

export interface GradeSummary {
  label: string; // "All instructors" or "SHINDLER, M."
  a: number;
  b: number;
  c: number;
  d: number;
  f: number;
  p: number;
  np: number;
  w: number;
  /** A through F */
  letterTotal: number;
  /** every recorded outcome, P/NP/W included */
  total: number;
  gpa: number | null;
}

export const LETTERS = ['a', 'b', 'c', 'd', 'f'] as const;
export type Letter = (typeof LETTERS)[number];

export function summarize(rows: readonly ApiGradeRow[], label: string, gpa?: number | null): GradeSummary {
  const sum = (k: keyof ApiGradeRow) => rows.reduce((acc, r) => acc + (Number(r[k]) || 0), 0);
  const s = {
    label,
    a: sum('gradeACount'),
    b: sum('gradeBCount'),
    c: sum('gradeCCount'),
    d: sum('gradeDCount'),
    f: sum('gradeFCount'),
    p: sum('gradePCount'),
    np: sum('gradeNPCount'),
    w: sum('gradeWCount'),
  };
  const letterTotal = s.a + s.b + s.c + s.d + s.f;
  // The API's averageGPA counts +/- grades, which the counts above can't reproduce, so use it.
  // A single row carries its own; a sum of rows uses the GPA passed in (from aggregateByCourse).
  const ownGpa = rows.length === 1 ? rows[0].averageGPA : null;
  return { ...s, letterTotal, total: letterTotal + s.p + s.np + s.w, gpa: gpa ?? ownGpa ?? null };
}

/** One summary per instructor, most students first. */
export function byInstructor(rows: readonly ApiGradeRow[]): GradeSummary[] {
  return rows
    .filter((r) => r.instructor)
    .map((r) => summarize([r], r.instructor!))
    .filter((s) => s.total > 0)
    .sort((x, y) => y.total - x.total || x.label.localeCompare(y.label));
}

/** Whole-number percentages of letter grades (A-F), rounded so they still read sensibly. */
export function letterPercents(s: GradeSummary): Record<Letter, number> {
  const out = { a: 0, b: 0, c: 0, d: 0, f: 0 };
  if (s.letterTotal === 0) return out;
  for (const k of LETTERS) out[k] = Math.round((s[k] / s.letterTotal) * 100);
  return out;
}

const fmt = new Intl.NumberFormat('en-US');

/** One sentence a screen reader can read instead of looking at the chart. */
export function gradeSentence(s: GradeSummary): string {
  if (s.letterTotal === 0) {
    if (s.p + s.np > 0) return `Pass/No Pass only: ${fmt.format(s.p)} passed and ${fmt.format(s.np)} did not.`;
    return 'No grades on record.';
  }
  const pct = letterPercents(s);
  const gpa = s.gpa !== null ? `Average GPA ${s.gpa.toFixed(2)} across ` : 'Across ';
  return (
    `${gpa}${fmt.format(s.letterTotal)} letter grades: ` +
    `${pct.a}% A, ${pct.b}% B, ${pct.c}% C, ${pct.d}% D, ${pct.f}% F.` +
    (s.w ? ` ${fmt.format(s.w)} withdrew.` : '')
  );
}

export function formatCount(n: number): string {
  return fmt.format(n);
}
