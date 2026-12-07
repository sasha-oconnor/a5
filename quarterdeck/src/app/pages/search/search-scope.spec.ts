import { convertToParamMap } from '@angular/router';
import { DEFAULT_REFINERS, sectionPasses } from '../../core/state/search-state';
import type { Section } from '../../domain/types';
import { cleanCourseNumber, scopeFromParams, scopeHeading, scopeToParams, websocQuery } from './search-scope';

const winter = { year: '2027', quarter: 'Winter' as const };
const params = (p: Record<string, string>) => convertToParamMap(p);

describe('search scope in the URL', () => {
  it('reads each kind of search', () => {
    expect(scopeFromParams(params({ dept: 'COMPSCI', num: '161' }))).toEqual({ mode: 'dept', dept: 'COMPSCI', num: '161' });
    expect(scopeFromParams(params({ dept: 'I&C SCI', level: 'LowerDiv' }))).toEqual({ mode: 'dept', dept: 'I&C SCI', level: 'LowerDiv' });
    expect(scopeFromParams(params({ ge: 'GE-2' }))).toEqual({ mode: 'ge', ge: 'GE-2' });
    expect(scopeFromParams(params({ instructor: '  pattis ' }))).toEqual({ mode: 'instructor', instructor: 'pattis' });
    expect(scopeFromParams(params({ q: 'algorithms' }))).toEqual({ mode: 'title', q: 'algorithms' });
  });

  it('ignores junk instead of sending it to the API', () => {
    expect(scopeFromParams(params({}))).toBeNull();
    expect(scopeFromParams(params({ ge: 'GE-99' }))).toBeNull();
    expect(scopeFromParams(params({ instructor: 'x' }))).toBeNull();
    expect(scopeFromParams(params({ dept: 'COMPSCI', num: 'DROP TABLE', level: 'Senior' }))).toEqual({ mode: 'dept', dept: 'COMPSCI' });
  });

  it('upper-cases department codes and course numbers (the API is case-sensitive)', () => {
    expect(scopeFromParams(params({ dept: 'compsci', num: '45c' }))).toEqual({ mode: 'dept', dept: 'COMPSCI', num: '45C' });
    expect(cleanCourseNumber('h 198')).toBe('H198');
    expect(cleanCourseNumber('161')).toBe('161');
    expect(cleanCourseNumber('1611234')).toBeNull();
  });

  it('round-trips through query params with the term', () => {
    const scope = { mode: 'dept' as const, dept: 'COMPSCI', level: 'UpperDiv' as const };
    const p = scopeToParams(scope, '2027-Winter');
    expect(p).toEqual({ dept: 'COMPSCI', level: 'UpperDiv', term: '2027-Winter' });
    expect(scopeFromParams(convertToParamMap(p))).toEqual(scope);
  });

  it('builds the WebSoc request, and none for title searches', () => {
    expect(websocQuery({ mode: 'dept', dept: 'COMPSCI', num: '161' }, winter)).toEqual({
      year: '2027',
      quarter: 'Winter',
      department: 'COMPSCI',
      courseNumber: '161',
    });
    expect(websocQuery({ mode: 'instructor', instructor: 'pattis' }, winter)).toMatchObject({ instructorName: 'pattis' });
    expect(websocQuery({ mode: 'title', q: 'algorithms' }, winter)).toBeNull();
  });

  it('writes headings people can read', () => {
    expect(scopeHeading({ mode: 'dept', dept: 'COMPSCI' }, 'Winter 2027')).toBe('COMPSCI classes in Winter 2027');
    expect(scopeHeading({ mode: 'dept', dept: 'COMPSCI', level: 'UpperDiv' }, 'Winter 2027')).toBe(
      'Upper-division COMPSCI classes in Winter 2027',
    );
    expect(scopeHeading({ mode: 'ge', ge: 'GE-2' }, 'Winter 2027')).toBe('GE II classes in Winter 2027');
    expect(scopeHeading({ mode: 'instructor', instructor: 'wong-ma' }, 'Winter 2027')).toBe(
      'Classes taught by Wong-Ma in Winter 2027',
    );
  });
});

describe('refiners', () => {
  const base: Section = {
    code: '34160',
    type: 'Lec',
    num: 'A',
    units: '4',
    instructors: ['SHINDLER, M.'],
    meetings: [{ tba: false, days: ['Tu', 'Th'], start: 9 * 60 + 30, end: 10 * 60 + 50, rooms: ['SSLH 100'] }],
    final: { kind: 'none' },
    status: 'open',
    cancelled: false,
    max: 100,
    enrolled: 50,
    waitlist: null,
    waitlistCap: null,
    restrictions: '',
    comment: '',
    updatedAt: '',
  };
  const never = () => false;

  it('passes everything by default except cancelled sections', () => {
    expect(sectionPasses(base, DEFAULT_REFINERS, never)).toBe(true);
    expect(sectionPasses({ ...base, cancelled: true }, DEFAULT_REFINERS, never)).toBe(false);
  });

  it('drops sections on days the student switched off, and keeps TBA ones', () => {
    const r = { ...DEFAULT_REFINERS, offDays: ['Th' as const] };
    expect(sectionPasses(base, r, never)).toBe(false);
    expect(sectionPasses({ ...base, meetings: [{ tba: true, days: [], start: 0, end: 0, rooms: [] }] }, r, never)).toBe(true);
  });

  it('applies start and end times to every meeting', () => {
    expect(sectionPasses(base, { ...DEFAULT_REFINERS, startAfter: 10 * 60 }, never)).toBe(false);
    expect(sectionPasses(base, { ...DEFAULT_REFINERS, startAfter: 9 * 60 }, never)).toBe(true);
    expect(sectionPasses(base, { ...DEFAULT_REFINERS, endBy: 12 * 60 }, never)).toBe(true);
    expect(sectionPasses(base, { ...DEFAULT_REFINERS, endBy: 10 * 60 }, never)).toBe(false);
  });

  it('filters by status, type, and fit', () => {
    expect(sectionPasses({ ...base, status: 'waitlist' }, { ...DEFAULT_REFINERS, openOnly: true }, never)).toBe(false);
    expect(sectionPasses(base, { ...DEFAULT_REFINERS, type: 'Dis' }, never)).toBe(false);
    expect(sectionPasses(base, { ...DEFAULT_REFINERS, fitsOnly: true }, () => true)).toBe(false);
  });
});
