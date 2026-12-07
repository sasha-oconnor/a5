import websocFixture from '../../testing/fixtures/websoc-2027-winter-compsci161.json';
import departments from '../../testing/fixtures/departments.json';
import type { ApiWebsoc } from '../core/api/anteater.types';
import { deptToSlug, slugToDept, courseId } from './slug';
import { DAY_INDEX } from './schedule';
import { weekdayOf } from './ics';
import { cleanInstructors, flattenWebsoc, instructorDisplay, sectionName, seatsLeft, titleCase, toFinal } from './websoc';

const resp = websocFixture.data as unknown as ApiWebsoc;

describe('flattenWebsoc (COMPSCI 161, Winter 2027)', () => {
  const offerings = flattenWebsoc(resp, '2027', new Map([['COMPSCI161', 'Design and Analysis of Algorithms']]));
  const cs161 = offerings[0];

  it('flattens to one course with its catalog title', () => {
    expect(offerings).toHaveLength(1);
    expect(cs161).toMatchObject({ courseId: 'COMPSCI161', dept: 'COMPSCI', number: '161', title: 'Design and Analysis of Algorithms' });
  });

  it('puts lectures before discussions', () => {
    const types = cs161.sections.map((s) => s.type);
    expect(types.indexOf('Lec')).toBeLessThan(types.indexOf('Dis'));
  });

  it('turns WebSoc strings into numbers and statuses', () => {
    const lecB = cs161.sections.find((s) => s.code === '34230')!;
    expect(lecB).toMatchObject({ type: 'Lec', num: 'B', status: 'open', max: 138, enrolled: 127, waitlist: 0 });
    expect(seatsLeft(lecB)).toBe(11);
    expect(lecB.meetings[0]).toMatchObject({ tba: false, days: ['Tu', 'Th'], start: 14 * 60, end: 15 * 60 + 20, rooms: ['RH 104'] });
    expect(sectionName(cs161, lecB)).toBe('COMPSCI 161 Lecture B');
  });

  it("reads WebSoc's 0-based final exam month (2 means March) and agrees with dayOfWeek", () => {
    const lecB = cs161.sections.find((s) => s.code === '34230')!;
    expect(lecB.final).toMatchObject({ kind: 'scheduled', date: '2027-03-18', start: 13 * 60 + 30, end: 15 * 60 + 30 });
    expect(weekdayOf(lecB.final.date!)).toBe(DAY_INDEX.Th);
  });

  it('drops STAFF placeholders when a real instructor is listed', () => {
    expect(cleanInstructors(['STAFF', 'STAFF', 'DILLENCOURT, M.'])).toEqual(['DILLENCOURT, M.']);
    expect(cleanInstructors(['STAFF', 'STAFF'])).toEqual(['STAFF']);
  });

  it('never reports negative seats for over-enrolled sections', () => {
    expect(seatsLeft({ max: 40, enrolled: 43 })).toBe(0);
  });
});

describe('flattenWebsoc (variable-topic courses)', () => {
  // GE II in Winter 2027 lists BIO SCI 9B twice under one course id, once per topic.
  const course = (title: string, code: string) => ({
    ...resp.schools[0].departments[0].courses[0],
    deptCode: 'BIO SCI',
    courseNumber: '9B',
    courseId: 'BIOSCI9B',
    courseTitle: title,
    sections: [{ ...resp.schools[0].departments[0].courses[0].sections[0], sectionCode: code }],
  });
  const twoTopics: ApiWebsoc = {
    schools: [
      {
        ...resp.schools[0],
        departments: [
          { ...resp.schools[0].departments[0], courses: [course('SCIENCE OF COOKING', '05051'), course('BIO&CHEM OF COOKING', '05050')] },
        ],
      },
    ],
  };

  it('keeps each topic title instead of the shared catalog title', () => {
    const out = flattenWebsoc(twoTopics, '2027', new Map([['BIOSCI9B', 'Generic Catalog Title']]));
    expect(out.map((o) => o.title)).toEqual(['Bio&Chem of Cooking', 'Science of Cooking']);
    expect(out.map((o) => o.sections[0].code)).toEqual(['05050', '05051']);
  });
});

describe('small formatters', () => {
  it('title-cases registrar abbreviations until the catalog title arrives', () => {
    expect(titleCase('DES&ANALYS OF ALGOR')).toBe('Des&Analys of Algor');
    expect(titleCase('CRIM/LAW & SOCIETY')).toBe('Crim/Law & Society');
    expect(titleCase('PRE-CALCULUS II')).toBe('Pre-Calculus II');
    expect(titleCase('MULTIVAR CALCULUS I')).toBe('Multivar Calculus I');
  });

  it('shows instructor names in normal case', () => {
    expect(instructorDisplay('SHINDLER, M.')).toBe('Shindler, M.');
    expect(instructorDisplay('AMIRI SANI, A.')).toBe('Amiri Sani, A.');
    expect(instructorDisplay('STAFF')).toBe('Staff (not yet assigned)');
  });

  it('handles missing and TBA finals', () => {
    expect(toFinal({ examStatus: 'NO_FINAL' }, '2027')).toEqual({ kind: 'none' });
    expect(toFinal({ examStatus: 'TBA_FINAL' }, '2027')).toEqual({ kind: 'tba' });
  });
});

describe('department slugs', () => {
  const codes = (departments.data as { deptCode: string }[]).map((d) => d.deptCode);

  it('round-trips every UCI department code', () => {
    expect(codes.length).toBeGreaterThan(150);
    for (const code of codes) expect(slugToDept(deptToSlug(code))).toBe(code);
  });

  it('makes readable URL segments', () => {
    expect(deptToSlug('I&C SCI')).toBe('I&C_SCI');
    expect(deptToSlug('CRM/LAW')).toBe('CRM-LAW');
    expect(courseId('I&C SCI', '33')).toBe('I&CSCI33');
  });
});
