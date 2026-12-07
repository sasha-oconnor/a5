import type { Quarter } from '../core/api/anteater.types';

export type { Quarter };

export interface Term {
  year: string;
  quarter: Quarter;
}

export const QUARTERS: readonly Quarter[] = ['Fall', 'Winter', 'Spring', 'Summer1', 'Summer10wk', 'Summer2'];

const QUARTER_LABEL: Record<Quarter, string> = {
  Fall: 'Fall',
  Winter: 'Winter',
  Spring: 'Spring',
  Summer1: 'Summer Session 1',
  Summer10wk: '10-Week Summer',
  Summer2: 'Summer Session 2',
};

/** "2027-Winter": stable key for storage and URLs. */
export function termKey(t: Term): string {
  return `${t.year}-${t.quarter}`;
}

export function parseTermKey(key: string | null | undefined): Term | null {
  const m = /^(\d{4})-(Fall|Winter|Spring|Summer1|Summer10wk|Summer2)$/.exec(key ?? '');
  return m ? { year: m[1], quarter: m[2] as Quarter } : null;
}

/** "Winter 2027", "Summer Session 1, 2027" */
export function termLabel(t: Term): string {
  const q = QUARTER_LABEL[t.quarter];
  return /\d$/.test(q) ? `${q}, ${t.year}` : `${q} ${t.year}`;
}

/** The catalog lists offered terms as "2027 Winter". */
export function catalogTermName(t: Term): string {
  return `${t.year} ${t.quarter}`;
}

export type DayCode = 'M' | 'Tu' | 'W' | 'Th' | 'F' | 'Sa' | 'Su';

/** One weekly meeting. Times are minutes after midnight, Pacific time. */
export interface Meeting {
  tba: boolean;
  days: DayCode[];
  start: number;
  end: number;
  rooms: string[];
}

export interface FinalExam {
  kind: 'scheduled' | 'none' | 'tba';
  /** YYYY-MM-DD */
  date?: string;
  start?: number;
  end?: number;
  rooms?: string[];
}

export type SectionStatus = 'open' | 'waitlist' | 'full' | 'newonly' | 'unknown';

export interface Section {
  code: string;
  type: string; // Lec, Dis, Lab, ...
  num: string; // A, A1, 1 ...
  units: string;
  instructors: string[];
  meetings: Meeting[];
  final: FinalExam;
  status: SectionStatus;
  cancelled: boolean;
  max: number;
  enrolled: number;
  waitlist: number | null;
  waitlistCap: number | null;
  restrictions: string;
  comment: string;
  updatedAt: string;
}

/** One course as offered in a term, with its sections. */
export interface Offering {
  courseId: string; // COMPSCI161
  dept: string; // COMPSCI
  number: string; // 161
  shortTitle: string; // registrar abbreviation
  title: string; // full catalog title when known, else the abbreviation in title case
  comment: string;
  sections: Section[];
}

/** Order of quarters within a calendar year. */
const QUARTER_ORDER: Record<Quarter, number> = { Winter: 0, Spring: 1, Summer1: 2, Summer10wk: 3, Summer2: 4, Fall: 5 };

export function compareTerms(a: Term, b: Term): number {
  return Number(a.year) - Number(b.year) || QUARTER_ORDER[a.quarter] - QUARTER_ORDER[b.quarter];
}

/** "2026 Fall" (the catalog's spelling) -> { year: '2026', quarter: 'Fall' } */
export function parseCatalogTerm(name: string): Term | null {
  const m = /^(\d{4}) (Fall|Winter|Spring|Summer1|Summer10wk|Summer2)$/.exec(name.trim());
  return m ? { year: m[1], quarter: m[2] as Quarter } : null;
}

/** The latest term in a catalog `terms` list, other than `except` (the term being viewed). */
export function latestCatalogTerm(names: readonly string[], except?: Term): Term | null {
  const skip = except ? termKey(except) : '';
  return names
    .map(parseCatalogTerm)
    .filter((t): t is Term => t !== null && termKey(t) !== skip)
    .reduce<Term | null>((best, t) => (!best || compareTerms(t, best) > 0 ? t : best), null);
}
