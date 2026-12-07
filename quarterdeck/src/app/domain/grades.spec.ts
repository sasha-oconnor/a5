import byCourse from '../../testing/fixtures/grades-by-course-compsci161.json';
import byOffering from '../../testing/fixtures/grades-by-offering-compsci161.json';
import type { ApiGradeRow } from '../core/api/anteater.types';
import { byInstructor, gradeSentence, letterPercents, summarize } from './grades';

const rows = byOffering.data as ApiGradeRow[];
const overall = (byCourse.data as ApiGradeRow[])[0];

describe('grade summaries', () => {
  it('sums per-instructor rows to the course totals', () => {
    const all = summarize(rows, 'All instructors', overall.averageGPA);
    expect(all.a).toBe(overall.gradeACount);
    expect(all.b).toBe(overall.gradeBCount);
    expect(all.f).toBe(overall.gradeFCount);
    expect(all.w).toBe(overall.gradeWCount);
    expect(all.gpa).toBeCloseTo(overall.averageGPA!, 6);
  });

  it('orders instructors by number of students', () => {
    const list = byInstructor(rows);
    expect(list.length).toBe(rows.length);
    for (let i = 1; i < list.length; i++) expect(list[i - 1].total).toBeGreaterThanOrEqual(list[i].total);
    expect(list[0].gpa).not.toBeNull();
  });

  it('writes a sentence a screen reader can read instead of the chart', () => {
    const all = summarize(rows, 'All instructors', overall.averageGPA);
    const pct = letterPercents(all);
    expect(pct.a + pct.b + pct.c + pct.d + pct.f).toBeGreaterThanOrEqual(98);
    expect(gradeSentence(all)).toMatch(/^Average GPA 3\.02 across [\d,]+ letter grades: \d+% A, \d+% B/);
  });

  it('describes Pass/No Pass courses without letter grades', () => {
    const pnp: ApiGradeRow = {
      gradeACount: 0, gradeBCount: 0, gradeCCount: 0, gradeDCount: 0, gradeFCount: 0,
      gradePCount: 40, gradeNPCount: 2, gradeWCount: 0, averageGPA: null, department: 'X', courseNumber: '1',
    };
    expect(gradeSentence(summarize([pnp], 'All'))).toBe('Pass/No Pass only: 40 passed and 2 did not.');
  });
});
