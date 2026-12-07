import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import websocFixture from '../../../testing/fixtures/websoc-2027-winter-compsci161.json';
import type { ApiWebsoc } from '../api/anteater.types';
import { Announcer } from '../a11y/announcer';
import type { Offering } from '../../domain/types';
import { exportPlanJson, parsePlanImport } from '../../domain/plan';
import { flattenWebsoc } from '../../domain/websoc';
import { PlanStore, planStats } from './plan-store';
import { TermState } from './term-state';

const [cs161] = flattenWebsoc(websocFixture.data as unknown as ApiWebsoc, '2027');
const lecB = cs161.sections.find((s) => s.code === '34230')!; // Tue, Thu 2:00-3:20 pm

/** A made-up course whose lecture overlaps COMPSCI 161 Lecture B. */
const clash: Offering = {
  ...cs161,
  courseId: 'COMPSCI122A',
  number: '122A',
  title: 'Introduction to Data Management',
  sections: [
    {
      ...lecB,
      code: '34100',
      num: 'A',
      meetings: [{ tba: false, days: ['Tu', 'Th'], start: 15 * 60, end: 16 * 60 + 20, rooms: ['SSL 270'] }],
      final: { kind: 'none' },
    },
  ],
};

describe('PlanStore', () => {
  let store: PlanStore;
  let spoken: string[];

  beforeEach(async () => {
    spoken = [];
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Announcer, useValue: { now: (m: string) => spoken.push(m), announce: (m: string) => spoken.push(m) } },
      ],
    });
    store = TestBed.inject(PlanStore);
    await store.load(); // jsdom has no IndexedDB, so this also covers the in-memory fallback
  });

  it('falls back to memory when IndexedDB is missing', () => {
    expect(store.persistent()).toBe(false);
    expect(store.active()).toBeNull();
  });

  it('creates Plan A on the first add and says what changed', async () => {
    expect(store.fitFor(cs161, lecB)).toEqual({ kind: 'no-plan' });
    await store.add(cs161, lecB);
    expect(store.active()?.name).toBe('Plan A');
    expect(store.has(lecB.code)).toBe(true);
    expect(store.fitFor(cs161, lecB)).toEqual({ kind: 'in-plan' });
    expect(spoken.at(-1)).toBe('Added COMPSCI 161 Lecture B to Plan A. 4 units planned. No conflicts.');
  });

  it('flags a clash before and after adding it', async () => {
    await store.add(cs161, lecB);
    const fit = store.fitFor(clash, clash.sections[0]);
    expect(fit.kind).toBe('conflicts');
    await store.add(clash, clash.sections[0]);
    expect(store.conflicts()).toHaveLength(1);
    expect(spoken.at(-1)).toContain('It conflicts with COMPSCI 161 Lecture B on Tue, Thu 3:00–3:20 pm.');
    expect(store.unitsLabel()).toBe('8 units');
  });

  it('removes sections and keeps the count right', async () => {
    await store.add(cs161, lecB);
    await store.remove(lecB.code);
    expect(store.sections()).toHaveLength(0);
    expect(spoken.at(-1)).toBe('Removed COMPSCI 161 Lecture B from Plan A. 0 units planned.');
  });

  it('keeps plans per term', async () => {
    const term = TestBed.inject(TermState);
    await store.add(cs161, lecB);
    term.select({ year: '2027', quarter: 'Spring' });
    expect(store.active()).toBeNull();
    term.select({ year: '2027', quarter: 'Winter' });
    expect(store.active()?.sections).toHaveLength(1);
  });

  it('duplicates, renames, and deletes plans', async () => {
    await store.add(cs161, lecB);
    const a = store.active()!;
    const b = await store.duplicate(a);
    expect(b.name).toBe('Plan B');
    expect(store.active()?.id).toBe(b.id);
    expect(b.sections.map((s) => s.code)).toEqual([lecB.code]);

    await store.rename(b, '  Backup  ');
    expect(store.active()?.name).toBe('Backup');

    await store.delete(store.active()!);
    expect(store.termPlans().map((p) => p.name)).toEqual(['Plan A']);
    expect(spoken.at(-1)).toBe('Deleted Backup. Plan A is now open.');
  });

  it('sums up a plan: units, courses, and clashes', async () => {
    await store.add(cs161, lecB);
    await store.add(clash, clash.sections[0]);
    expect(planStats(store.active()!)).toEqual({ units: '8 units', courses: 2, conflicts: 1 });
  });

  it('imports a plan file into its own term, renaming it if the name is taken', async () => {
    const term = TestBed.inject(TermState);
    await store.add(cs161, lecB);
    const file = exportPlanJson(store.active()!);

    const again = parsePlanImport(file, 'imported-1', 10);
    if (!again.ok) throw new Error(again.error);
    const saved = await store.importPlan(again.plan);
    expect(saved.name).toBe('Plan A (imported)');
    expect(store.active()?.id).toBe('imported-1');

    const spring = parsePlanImport(file.replace('"quarter": "Winter"', '"quarter": "Spring"'), 'imported-2', 11);
    if (!spring.ok) throw new Error(spring.error);
    await store.importPlan(spring.plan);
    expect(term.key()).toBe('2027-Spring');
    expect(store.active()?.name).toBe('Plan A');
    expect(store.otherTerms().map((t) => [t.label, t.plans])).toEqual([['Winter 2027', 2]]);
  });

  it('refreshes seats with one WebSoc call and keeps edits made meanwhile', async () => {
    const http = TestBed.inject(HttpTestingController);
    await store.add(cs161, lecB);
    const pending = store.refreshSeats();
    const req = http.expectOne((r) => r.url.endsWith('/websoc') && r.params.get('sectionCodes') === lecB.code);
    await store.add(clash, clash.sections[0]); // added while the request is out

    const fresh = structuredClone(websocFixture) as typeof websocFixture;
    const section = fresh.data.schools[0].departments[0].courses[0].sections.find((x) => x.sectionCode === lecB.code)!;
    section.status = 'Waitl';
    req.flush(fresh);

    const result = await pending;
    expect(result?.changes).toEqual(['COMPSCI 161 Lecture B is now Waitlisted (was Open).']);
    expect(store.sections().map((s) => [s.code, s.status])).toEqual([
      [lecB.code, 'waitlist'],
      ['34100', 'open'],
    ]);
    expect(store.active()?.seatsCheckedAt).toBeGreaterThan(0);
  });
});
