import type { ApiFinalExam, ApiMeeting, ApiSection, ApiWebsoc } from '../core/api/anteater.types';
import { formatUnitRange, parseDays, parseUnits, toMinutes } from './schedule';
import type { FinalExam, Meeting, Offering, Section, SectionStatus } from './types';

export const SECTION_TYPE_LABEL: Record<string, string> = {
  Lec: 'Lecture',
  Dis: 'Discussion',
  Lab: 'Lab',
  Sem: 'Seminar',
  Tut: 'Tutorial',
  Res: 'Research',
  Act: 'Activity',
  Col: 'Colloquium',
  Fld: 'Field work',
  Qiz: 'Quiz',
  Stu: 'Studio',
  Tap: 'Tutorial assistance',
};

const TYPE_ORDER = ['Lec', 'Sem', 'Dis', 'Lab', 'Tut', 'Qiz', 'Act', 'Stu', 'Fld', 'Col', 'Res'];

export const STATUS_LABEL: Record<SectionStatus, string> = {
  open: 'Open',
  waitlist: 'Waitlisted',
  full: 'Full',
  newonly: 'New students only',
  unknown: 'Status unknown',
};

export function sectionTypeLabel(type: string): string {
  return SECTION_TYPE_LABEL[type] ?? type;
}

function toInt(value: string | undefined): number | null {
  if (value === undefined || value.trim() === '') return null;
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : null;
}

function toStatus(status: string): SectionStatus {
  switch (status.trim().toUpperCase()) {
    case 'OPEN':
      return 'open';
    case 'WAITL':
      return 'waitlist';
    case 'FULL':
      return 'full';
    case 'NEWONLY':
      return 'newonly';
    default:
      return 'unknown';
  }
}

function toMeeting(m: ApiMeeting): Meeting {
  if (m.timeIsTBA) return { tba: true, days: [], start: 0, end: 0, rooms: [] };
  return {
    tba: false,
    days: parseDays(m.days),
    start: toMinutes(m.startTime),
    end: toMinutes(m.endTime),
    rooms: (m.bldg ?? []).filter((b) => b && b !== 'TBA'),
  };
}

/** WebSoc's final-exam month is 0-based (2 = March); the year is the term's year. */
export function toFinal(f: ApiFinalExam | undefined, termYear: string): FinalExam {
  if (!f || f.examStatus === 'NO_FINAL') return { kind: 'none' };
  if (f.examStatus !== 'SCHEDULED_FINAL' || f.month === undefined || f.day === undefined || !f.startTime || !f.endTime) {
    return { kind: 'tba' };
  }
  const mm = String(f.month + 1).padStart(2, '0');
  const dd = String(f.day).padStart(2, '0');
  return {
    kind: 'scheduled',
    date: `${termYear}-${mm}-${dd}`,
    start: toMinutes(f.startTime),
    end: toMinutes(f.endTime),
    rooms: (f.bldg ?? []).filter(Boolean),
  };
}

/** Deduped instructor list; "STAFF" only when nobody is named. */
export function cleanInstructors(names: string[]): string[] {
  const unique = [...new Set(names.map((n) => n.trim()).filter(Boolean))];
  const named = unique.filter((n) => n.toUpperCase() !== 'STAFF');
  return named.length ? named : ['STAFF'];
}

export function normalizeSection(s: ApiSection, termYear: string): Section {
  const max = toInt(s.maxCapacity) ?? 0;
  const enrolled = toInt(s.numCurrentlyEnrolled?.totalEnrolled) ?? toInt(s.numCurrentlyEnrolled?.sectionEnrolled) ?? 0;
  return {
    code: s.sectionCode,
    type: s.sectionType,
    num: s.sectionNum,
    units: s.units,
    instructors: cleanInstructors(s.instructors ?? []),
    meetings: (s.meetings ?? []).map(toMeeting),
    final: toFinal(s.finalExam, termYear),
    status: toStatus(s.status ?? ''),
    cancelled: !!s.isCancelled,
    max,
    enrolled,
    waitlist: toInt(s.numOnWaitlist),
    waitlistCap: toInt(s.numWaitlistCap),
    restrictions: s.restrictions ?? '',
    comment: (s.sectionComment ?? '').trim(),
    updatedAt: s.updatedAt ?? '',
  };
}

/**
 * "DES&ANALYS OF ALGOR" -> "Des&Analys of Algor", "PRE-CALCULUS II" -> "Pre-Calculus II": used
 * only until the catalog title arrives. Roman numerals stay capitals.
 */
export function titleCase(abbrev: string): string {
  const small = new Set(['OF', 'AND', 'IN', 'TO', 'FOR', 'THE', 'A', 'ON', 'AT', 'BY']);
  const roman = /^(i{1,3}|iv|vi{0,3}|ix|x)$/i;
  return abbrev
    .toLowerCase()
    .split(/(\s+|&|\/|-)/)
    .map((w, i) => {
      if (roman.test(w)) return w.toUpperCase();
      if (i > 0 && small.has(w.toUpperCase())) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join('');
}

function courseNumeric(num: string): number {
  const m = /\d+/.exec(num);
  return m ? Number(m[0]) : Number.MAX_SAFE_INTEGER;
}

function sectionSort(a: Section, b: Section): number {
  const ta = TYPE_ORDER.indexOf(a.type);
  const tb = TYPE_ORDER.indexOf(b.type);
  return (ta === -1 ? 99 : ta) - (tb === -1 ? 99 : tb) || a.num.localeCompare(b.num, 'en', { numeric: true });
}

/**
 * WebSoc nests schools > departments > courses and returns courses unsorted; flatten and sort.
 * A variable-topic course can appear twice under one id with different topic titles (BIO SCI 9B
 * in Winter 2027); those keep their own topic titles instead of sharing the generic catalog one.
 */
export function flattenWebsoc(resp: ApiWebsoc, termYear: string, titles?: ReadonlyMap<string, string>): Offering[] {
  const courses = (resp.schools ?? []).flatMap((school) =>
    (school.departments ?? []).flatMap((dept) => dept.courses ?? []),
  );
  const idOf = (c: (typeof courses)[number]) => c.courseId || `${c.deptCode.replaceAll(' ', '')}${c.courseNumber}`;
  const seen = new Map<string, number>();
  for (const c of courses) seen.set(idOf(c), (seen.get(idOf(c)) ?? 0) + 1);

  const offerings: Offering[] = courses.map((c) => {
    const id = idOf(c);
    const topic = (seen.get(id) ?? 0) > 1;
    return {
      courseId: id,
      dept: c.deptCode,
      number: c.courseNumber,
      shortTitle: c.courseTitle,
      title: (!topic && titles?.get(id)) || titleCase(c.courseTitle),
      comment: (c.courseComment ?? '').trim(),
      sections: (c.sections ?? []).map((s) => normalizeSection(s, termYear)).sort(sectionSort),
    };
  });
  return offerings.sort(
    (a, b) =>
      a.dept.localeCompare(b.dept) ||
      courseNumeric(a.number) - courseNumeric(b.number) ||
      a.number.localeCompare(b.number, 'en', { numeric: true }) ||
      a.shortTitle.localeCompare(b.shortTitle),
  );
}

/** "COMPSCI 161 Lecture A" */
export function sectionName(o: { dept: string; number: string }, s: { type: string; num: string }): string {
  return `${o.dept} ${o.number} ${sectionTypeLabel(s.type)} ${s.num}`;
}

/** Seats left (never negative: over-enrolled sections exist). */
export function seatsLeft(s: Pick<Section, 'max' | 'enrolled'>): number {
  return Math.max(0, s.max - s.enrolled);
}

/** "SHINDLER, M." -> "Shindler, M." for display */
export function instructorDisplay(name: string): string {
  if (name.toUpperCase() === 'STAFF') return 'Staff (not yet assigned)';
  return name
    .split(/(\s+|-)/)
    .map((part) => (/^[A-Z]{2,}/.test(part) ? part.charAt(0) + part.slice(1).toLowerCase() : part))
    .join('');
}

/** A course's units, from the first section that carries any (discussions list "0"). */
export function courseUnits(sections: readonly Pick<Section, 'units'>[]): string {
  const carrying = sections.find((s) => parseUnits(s.units).max > 0);
  return formatUnitRange(parseUnits(carrying?.units ?? '0'));
}
