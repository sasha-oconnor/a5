import websocFixture from '../../testing/fixtures/websoc-2027-winter-compsci161.json';
import type { ApiWebsoc } from '../core/api/anteater.types';
import {
  addSection,
  colorFor,
  exportPlanJson,
  mergeRefresh,
  newPlan,
  nextPlanName,
  parsePlanImport,
  removeSection,
} from './plan';
import type { Offering } from './types';
import { STATUS_LABEL, flattenWebsoc } from './websoc';

const term = { year: '2027', quarter: 'Winter' as const };
const [cs161] = flattenWebsoc(websocFixture.data as unknown as ApiWebsoc, '2027');
const lec = cs161.sections.find((s) => s.type === 'Lec')!;
const dis = cs161.sections.find((s) => s.type === 'Dis')!;

describe('plans', () => {
  it('names new plans A, B, C', () => {
    expect(nextPlanName([])).toBe('Plan A');
    expect(nextPlanName([{ name: 'Plan A' }, { name: 'Plan C' }])).toBe('Plan B');
  });

  it('adds sections once, keeps one color per course, and removes them', () => {
    let plan = newPlan(term, 'Plan A', 'p1', 1);
    plan = addSection(plan, cs161, lec, 2);
    plan = addSection(plan, cs161, lec, 3);
    expect(plan.sections).toHaveLength(1);
    plan = addSection(plan, cs161, dis, 4);
    expect(plan.sections[1].colorIndex).toBe(plan.sections[0].colorIndex);
    expect(colorFor(plan, 'OTHER101')).not.toBe(plan.sections[0].colorIndex);
    plan = removeSection(plan, lec.code, 5);
    expect(plan.sections.map((s) => s.code)).toEqual([dis.code]);
    expect(plan.updatedAt).toBe(5);
  });

  it('merges refreshed seats and describes changes in plain words', () => {
    let plan = newPlan(term, 'Plan A', 'p1', 1);
    plan = addSection(plan, cs161, lec, 2);
    plan = addSection(plan, cs161, dis, 2);
    const next = lec.status === 'full' ? 'open' : 'full';
    const fresh: Offering[] = [{ ...cs161, sections: [{ ...lec, status: next, enrolled: lec.max }] }];
    const r = mergeRefresh(plan, fresh, 10);
    expect(r.updated).toBe(1);
    expect(r.changes).toEqual([
      `COMPSCI 161 Lecture ${lec.num} is now ${STATUS_LABEL[next]} (was ${STATUS_LABEL[lec.status]}).`,
    ]);
    expect(r.missing).toEqual([`COMPSCI 161 Discussion ${dis.num} is no longer listed for this term.`]);
    expect(r.plan.sections.find((s) => s.code === dis.code)?.missing).toBe(true);
    expect(r.plan.seatsCheckedAt).toBe(10);
  });

  it('round-trips through a downloaded JSON file', () => {
    let plan = newPlan(term, 'Plan B', 'p1', 1);
    plan = addSection(plan, cs161, lec, 2);
    const r = parsePlanImport(exportPlanJson(plan), 'p2', 99);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.plan.id).toBe('p2');
    expect(r.plan.name).toBe('Plan B');
    expect(r.plan.termKey).toBe('2027-Winter');
    expect(r.plan.sections[0]).toMatchObject({ code: lec.code, dept: 'COMPSCI', number: '161', meetings: lec.meetings });
  });

  it('rejects files that are not plans', () => {
    expect(parsePlanImport('not json', 'x', 1)).toMatchObject({ ok: false });
    expect(parsePlanImport('{"plan":{"term":{"year":"2027","quarter":"Autumn"},"sections":[]}}', 'x', 1)).toMatchObject({ ok: false });
    expect(parsePlanImport('{"plan":{"term":{"year":"2027","quarter":"Winter"},"sections":[{"code":"oops"}]}}', 'x', 1)).toMatchObject({ ok: false });
  });
});
