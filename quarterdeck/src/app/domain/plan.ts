import type { Schedulable } from './schedule';
import type { DayCode, FinalExam, Meeting, Offering, Section, SectionStatus, Term } from './types';
import { QUARTERS, termKey } from './types';
import { STATUS_LABEL, sectionName } from './websoc';

/** Number of carbon-copy colors a plan cycles through. */
export const COPY_COLORS = 8;

/** A section saved into a plan: a full snapshot, so the plan works without the network. */
export interface PlannedSection extends Section {
  courseId: string;
  dept: string;
  number: string;
  title: string;
  shortTitle: string;
  colorIndex: number;
  addedAt: number;
  /** true when the last seat refresh didn't find this section any more */
  missing?: boolean;
}

export interface Plan {
  schema: 1;
  id: string;
  name: string;
  termKey: string;
  term: Term;
  sections: PlannedSection[];
  createdAt: number;
  updatedAt: number;
  seatsCheckedAt?: number;
}

export function newPlan(term: Term, name: string, id: string, now: number): Plan {
  return { schema: 1, id, name, termKey: termKey(term), term, sections: [], createdAt: now, updatedAt: now };
}

/** "Plan A", "Plan B", ... the first letter not already used. */
export function nextPlanName(existing: readonly { name: string }[]): string {
  const used = new Set(existing.map((p) => p.name.trim().toLowerCase()));
  for (let i = 0; i < 26; i++) {
    const name = `Plan ${String.fromCharCode(65 + i)}`;
    if (!used.has(name.toLowerCase())) return name;
  }
  return `Plan ${existing.length + 1}`;
}

/** Same course keeps its color; a new course takes the first copy color not in use. */
export function colorFor(plan: Plan, courseId: string): number {
  const existing = plan.sections.find((s) => s.courseId === courseId);
  if (existing) return existing.colorIndex;
  const used = new Set(plan.sections.map((s) => s.colorIndex));
  for (let i = 0; i < COPY_COLORS; i++) if (!used.has(i)) return i;
  return new Set(plan.sections.map((s) => s.courseId)).size % COPY_COLORS;
}

export function hasSection(plan: Plan | null | undefined, code: string): boolean {
  return !!plan?.sections.some((s) => s.code === code);
}

export function toPlanned(offering: Offering, section: Section, colorIndex: number, now: number): PlannedSection {
  return {
    ...structuredClone(section),
    courseId: offering.courseId,
    dept: offering.dept,
    number: offering.number,
    title: offering.title,
    shortTitle: offering.shortTitle,
    colorIndex,
    addedAt: now,
  };
}

export function addSection(plan: Plan, offering: Offering, section: Section, now: number): Plan {
  if (hasSection(plan, section.code)) return plan;
  const planned = toPlanned(offering, section, colorFor(plan, offering.courseId), now);
  return { ...plan, sections: [...plan.sections, planned], updatedAt: now };
}

export function removeSection(plan: Plan, code: string, now: number): Plan {
  return { ...plan, sections: plan.sections.filter((s) => s.code !== code), updatedAt: now };
}

export function asSchedulable(s: PlannedSection): Schedulable {
  return { key: s.code, courseKey: s.courseId, meetings: s.meetings, final: s.final, cancelled: s.cancelled };
}

export function offeringAsSchedulable(o: Offering, s: Section): Schedulable {
  return { key: s.code, courseKey: o.courseId, meetings: s.meetings, final: s.final, cancelled: s.cancelled };
}

export interface RefreshResult {
  plan: Plan;
  changes: string[];
  missing: string[];
  updated: number;
}

/** Folds fresh WebSoc data into a plan's snapshots and lists what changed, in plain words. */
export function mergeRefresh(plan: Plan, fresh: readonly Offering[], now: number): RefreshResult {
  const byCode = new Map<string, { o: Offering; s: Section }>();
  for (const o of fresh) for (const s of o.sections) byCode.set(s.code, { o, s });
  const changes: string[] = [];
  const missing: string[] = [];
  let updated = 0;

  const sections = plan.sections.map((old) => {
    const name = sectionName(old, old);
    const hit = byCode.get(old.code);
    if (!hit) {
      if (!old.missing) missing.push(`${name} is no longer listed for this term.`);
      return { ...old, missing: true };
    }
    const s = hit.s;
    updated++;
    if (s.cancelled && !old.cancelled) changes.push(`${name} was cancelled.`);
    else if (s.status !== old.status) {
      changes.push(`${name} is now ${STATUS_LABEL[s.status]} (was ${STATUS_LABEL[old.status]}).`);
    }
    if (JSON.stringify(s.meetings) !== JSON.stringify(old.meetings)) changes.push(`${name} has a new meeting time.`);
    if (JSON.stringify(s.final) !== JSON.stringify(old.final)) changes.push(`${name} has a new final exam time.`);
    return {
      ...old,
      ...structuredClone(s),
      title: old.title,
      missing: false,
    } satisfies PlannedSection;
  });

  return {
    plan: { ...plan, sections, seatsCheckedAt: now, updatedAt: now },
    changes,
    missing,
    updated,
  };
}

// ---------------------------------------------------------------------------
// JSON export / import
// ---------------------------------------------------------------------------

export interface PlanFile {
  app: 'quarterdeck';
  version: 1;
  exportedAt: string;
  plan: Plan;
}

export function exportPlanJson(plan: Plan, now = new Date()): string {
  const file: PlanFile = { app: 'quarterdeck', version: 1, exportedAt: now.toISOString(), plan };
  return JSON.stringify(file, null, 2);
}

const DAYS: readonly DayCode[] = ['M', 'Tu', 'W', 'Th', 'F', 'Sa', 'Su'];
const STATUSES: readonly SectionStatus[] = ['open', 'waitlist', 'full', 'newonly', 'unknown'];

type Json = Record<string, unknown>;

const isObj = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
const num = (v: unknown, fallback = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const minutes = (v: unknown): number => Math.min(24 * 60, Math.max(0, Math.round(num(v))));

function readMeeting(v: unknown): Meeting | null {
  if (!isObj(v)) return null;
  const days = Array.isArray(v['days']) ? (v['days'] as unknown[]).filter((d): d is DayCode => DAYS.includes(d as DayCode)) : [];
  return {
    tba: v['tba'] === true,
    days,
    start: minutes(v['start']),
    end: minutes(v['end']),
    rooms: Array.isArray(v['rooms']) ? (v['rooms'] as unknown[]).map((r) => str(r)).filter(Boolean) : [],
  };
}

function readFinal(v: unknown): FinalExam {
  if (!isObj(v)) return { kind: 'none' };
  const kind = v['kind'] === 'scheduled' || v['kind'] === 'tba' ? v['kind'] : 'none';
  if (kind !== 'scheduled') return { kind };
  const date = str(v['date']);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { kind: 'tba' };
  return {
    kind,
    date,
    start: minutes(v['start']),
    end: minutes(v['end']),
    rooms: Array.isArray(v['rooms']) ? (v['rooms'] as unknown[]).map((r) => str(r)).filter(Boolean) : [],
  };
}

function readSection(v: unknown, index: number): PlannedSection | null {
  if (!isObj(v)) return null;
  const code = str(v['code']);
  const dept = str(v['dept']);
  const number = str(v['number']);
  if (!/^\d{5}$/.test(code) || !dept || !number) return null;
  const status = STATUSES.includes(v['status'] as SectionStatus) ? (v['status'] as SectionStatus) : 'unknown';
  const waitlist = v['waitlist'] === null ? null : num(v['waitlist'], 0);
  const waitlistCap = v['waitlistCap'] === null ? null : num(v['waitlistCap'], 0);
  return {
    code,
    type: str(v['type'], 'Lec'),
    num: str(v['num']),
    units: str(v['units'], '0'),
    instructors: Array.isArray(v['instructors']) ? (v['instructors'] as unknown[]).map((i) => str(i)).filter(Boolean) : [],
    meetings: Array.isArray(v['meetings']) ? (v['meetings'] as unknown[]).map(readMeeting).filter((m): m is Meeting => m !== null) : [],
    final: readFinal(v['final']),
    status,
    cancelled: v['cancelled'] === true,
    max: num(v['max']),
    enrolled: num(v['enrolled']),
    waitlist,
    waitlistCap,
    restrictions: str(v['restrictions']),
    comment: str(v['comment']),
    updatedAt: str(v['updatedAt']),
    courseId: str(v['courseId'], `${dept.replaceAll(' ', '')}${number}`),
    dept,
    number,
    title: str(v['title'], `${dept} ${number}`),
    shortTitle: str(v['shortTitle']),
    colorIndex: Math.abs(Math.round(num(v['colorIndex'], index))) % COPY_COLORS,
    addedAt: num(v['addedAt'], Date.now()),
    missing: v['missing'] === true ? true : undefined,
  };
}

export type ImportResult = { ok: true; plan: Plan } | { ok: false; error: string };

/** Reads a plan file someone downloaded from Quarterdeck. Never trusts the file's shape. */
export function parsePlanImport(text: string, newId: string, now: number): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "That file isn't valid JSON. Choose a plan file you downloaded from Quarterdeck." };
  }
  const raw = isObj(data) && isObj(data['plan']) ? data['plan'] : data;
  if (!isObj(raw)) return { ok: false, error: "That file doesn't contain a Quarterdeck plan." };
  const term = isObj(raw['term']) ? raw['term'] : null;
  const year = str(term?.['year']);
  const quarter = str(term?.['quarter']);
  if (!/^\d{4}$/.test(year) || !QUARTERS.includes(quarter as Term['quarter'])) {
    return { ok: false, error: "That file doesn't say which term the plan is for." };
  }
  const rawSections = Array.isArray(raw['sections']) ? (raw['sections'] as unknown[]) : null;
  if (!rawSections) return { ok: false, error: "That file doesn't list any sections." };
  if (rawSections.length > 60) return { ok: false, error: 'That plan has more than 60 sections, which looks wrong.' };
  const sections = rawSections.map(readSection).filter((s): s is PlannedSection => s !== null);
  if (sections.length !== rawSections.length) {
    return { ok: false, error: 'Some sections in that file are damaged, so nothing was imported.' };
  }
  const t: Term = { year, quarter: quarter as Term['quarter'] };
  const name = str(raw['name']).trim().slice(0, 40) || 'Imported plan';
  return {
    ok: true,
    plan: {
      schema: 1,
      id: newId,
      name,
      term: t,
      termKey: termKey(t),
      sections,
      createdAt: now,
      updatedAt: now,
    },
  };
}
