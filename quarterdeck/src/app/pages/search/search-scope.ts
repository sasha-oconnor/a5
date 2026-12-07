import type { Params } from '@angular/router';
import type { WebsocQuery } from '../../core/api/anteater-api';
import { type Division, GE_CATEGORIES, type SearchMode, geShort } from '../../core/state/search-state';
import type { Term } from '../../domain/types';

/**
 * One search, as it lives in the URL:
 *   ?dept=COMPSCI&num=161      ?dept=COMPSCI&level=UpperDiv
 *   ?ge=GE-2                   ?instructor=pattis          ?q=algorithms
 * plus &term=2027-Winter so a shared link opens the same quarter.
 */
export interface SearchScope {
  mode: SearchMode;
  dept?: string;
  num?: string;
  level?: Division;
  ge?: string;
  instructor?: string;
  q?: string;
}

interface ParamSource {
  get(name: string): string | null;
}

const LEVELS: readonly Division[] = ['LowerDiv', 'UpperDiv', 'Graduate'];

/** "161", "45c", "h 198" -> "161", "45C", "H198"; anything else -> null. */
export function cleanCourseNumber(value: string | null | undefined): string | null {
  const v = (value ?? '').replace(/\s+/g, '').toUpperCase();
  return /^[A-Z]{0,2}\d{1,3}[A-Z]{0,3}$/.test(v) ? v : null;
}

function cleanText(value: string | null | undefined, max: number): string {
  return (value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

export function scopeFromParams(p: ParamSource): SearchScope | null {
  const dept = cleanText(p.get('dept'), 12).toUpperCase();
  if (dept) {
    const num = cleanCourseNumber(p.get('num'));
    const level = LEVELS.find((l) => l === p.get('level'));
    return { mode: 'dept', dept, ...(num ? { num } : {}), ...(level && !num ? { level } : {}) };
  }
  const ge = GE_CATEGORIES.find((g) => g.value === p.get('ge'))?.value;
  if (ge) return { mode: 'ge', ge };
  const instructor = cleanText(p.get('instructor'), 40);
  if (instructor.length >= 2) return { mode: 'instructor', instructor };
  const q = cleanText(p.get('q'), 60);
  if (q.length >= 2) return { mode: 'title', q };
  return null;
}

export function scopeToParams(s: SearchScope, termKey: string): Params {
  const base: Params = { term: termKey };
  switch (s.mode) {
    case 'dept':
      return { dept: s.dept, ...(s.num ? { num: s.num } : {}), ...(s.level && !s.num ? { level: s.level } : {}), ...base };
    case 'ge':
      return { ge: s.ge, ...base };
    case 'instructor':
      return { instructor: s.instructor, ...base };
    case 'title':
      return { q: s.q, ...base };
  }
}

/** The WebSoc request for a browse scope (title searches use the catalog instead). */
export function websocQuery(s: SearchScope, term: Term): WebsocQuery | null {
  const t = { year: term.year, quarter: term.quarter };
  switch (s.mode) {
    case 'dept':
      return s.dept
        ? { ...t, department: s.dept, ...(s.num ? { courseNumber: s.num } : {}), ...(s.level ? { division: s.level } : {}) }
        : null;
    case 'ge':
      return s.ge ? { ...t, ge: s.ge } : null;
    case 'instructor':
      return s.instructor ? { ...t, instructorName: s.instructor } : null;
    default:
      return null;
  }
}

const LEVEL_WORD: Record<Exclude<Division, ''>, string> = {
  LowerDiv: 'Lower-division',
  UpperDiv: 'Upper-division',
  Graduate: 'Graduate',
};

function capitalize(words: string): string {
  return words.replace(/(^|[\s-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}

/** Results heading, e.g. "COMPSCI classes in Winter 2027". */
export function scopeHeading(s: SearchScope, termLabel: string): string {
  switch (s.mode) {
    case 'dept':
      if (s.num) return `${s.dept} ${s.num} in ${termLabel}`;
      if (s.level) return `${LEVEL_WORD[s.level]} ${s.dept} classes in ${termLabel}`;
      return `${s.dept} classes in ${termLabel}`;
    case 'ge':
      return `${geShort(s.ge ?? '')} classes in ${termLabel}`;
    case 'instructor':
      return `Classes taught by ${capitalize(s.instructor ?? '')} in ${termLabel}`;
    case 'title':
      return `Courses with “${s.q}” in the title`;
  }
}

export function sameScope(a: SearchScope | null, b: SearchScope | null): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
