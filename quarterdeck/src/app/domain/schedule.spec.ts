import {
  conflictsBetween,
  findConflicts,
  formatClock,
  formatDate,
  formatDays,
  formatTimeRange,
  formatUnitRange,
  meetingsOverlap,
  parseDays,
  parseUnits,
  spokenTimeRange,
  unitRange,
  type Schedulable,
} from './schedule';
import type { Meeting } from './types';

const meeting = (days: string, start: string, end: string): Meeting => {
  const toMin = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };
  return { tba: false, days: parseDays(days), start: toMin(start), end: toMin(end), rooms: [] };
};

const item = (key: string, courseKey: string, meetings: Meeting[], final: Schedulable['final'] = { kind: 'none' }): Schedulable => ({
  key,
  courseKey,
  meetings,
  final,
});

describe('parseDays', () => {
  // Every day string that appears in Winter 2027 WebSoc data.
  const cases: [string, string[]][] = [
    ['M', ['M']],
    ['Tu', ['Tu']],
    ['W', ['W']],
    ['Th', ['Th']],
    ['F', ['F']],
    ['Sa', ['Sa']],
    ['MW', ['M', 'W']],
    ['MF', ['M', 'F']],
    ['WF', ['W', 'F']],
    ['TuTh', ['Tu', 'Th']],
    ['MWF', ['M', 'W', 'F']],
    ['TuWTh', ['Tu', 'W', 'Th']],
    ['MTuTh', ['M', 'Tu', 'Th']],
    ['MTuWTh', ['M', 'Tu', 'W', 'Th']],
    ['MTuWThFSa', ['M', 'Tu', 'W', 'Th', 'F', 'Sa']],
  ];
  it.each(cases)('reads %s', (input, expected) => {
    expect(parseDays(input)).toEqual(expected);
  });

  it('handles Sunday and empty strings', () => {
    expect(parseDays('SaSu')).toEqual(['Sa', 'Su']);
    expect(parseDays('')).toEqual([]);
  });
});

describe('time and day formatting', () => {
  it('formats clock times and ranges', () => {
    expect(formatClock(0)).toBe('12:00 am');
    expect(formatClock(12 * 60)).toBe('12:00 pm');
    expect(formatClock(14 * 60 + 5)).toBe('2:05 pm');
    expect(formatTimeRange(14 * 60, 15 * 60 + 20)).toBe('2:00–3:20 pm');
    expect(formatTimeRange(11 * 60, 12 * 60 + 20)).toBe('11:00 am–12:20 pm');
    expect(spokenTimeRange(14 * 60, 15 * 60 + 20)).toBe('2:00 to 3:20 pm');
  });

  it('spells out days', () => {
    expect(formatDays(['M', 'W', 'F'])).toBe('Mon, Wed, Fri');
    expect(formatDays(['Tu', 'Th'], 'long')).toBe('Tuesday, Thursday');
  });

  it('formats ISO dates without time zone drift', () => {
    expect(formatDate('2027-03-18')).toBe('Thu, Mar 18');
  });
});

describe('overlaps and conflicts', () => {
  it('detects overlapping meetings on a shared day', () => {
    expect(meetingsOverlap(meeting('TuTh', '14:00', '15:20'), meeting('Th', '15:00', '15:50'))).toBe(true);
  });

  it('allows back-to-back classes', () => {
    expect(meetingsOverlap(meeting('MWF', '10:00', '10:50'), meeting('MWF', '10:50', '11:40'))).toBe(false);
  });

  it('ignores different days and TBA meetings', () => {
    expect(meetingsOverlap(meeting('MW', '10:00', '11:20'), meeting('TuTh', '10:00', '11:20'))).toBe(false);
    const tba: Meeting = { tba: true, days: [], start: 0, end: 0, rooms: [] };
    expect(meetingsOverlap(tba, meeting('MW', '10:00', '11:20'))).toBe(false);
  });

  it('reports the shared days and the overlapping window', () => {
    const [c] = conflictsBetween(
      item('1', 'A', [meeting('MWF', '10:00', '10:50')]),
      item('2', 'B', [meeting('MW', '10:30', '11:50')]),
    );
    expect(c).toMatchObject({ kind: 'class', days: ['M', 'W'], start: 630, end: 650 });
  });

  it('flags final exams on the same date and time, but only across different courses', () => {
    const final = { kind: 'scheduled' as const, date: '2027-03-15', start: 8 * 60, end: 10 * 60 };
    const later = { kind: 'scheduled' as const, date: '2027-03-15', start: 9 * 60, end: 11 * 60 };
    expect(conflictsBetween(item('1', 'A', [], final), item('2', 'B', [], later))[0].kind).toBe('final');
    expect(conflictsBetween(item('1', 'A', [], final), item('2', 'A', [], later))).toEqual([]);
    const otherDay = { ...later, date: '2027-03-16' };
    expect(conflictsBetween(item('1', 'A', [], final), item('2', 'B', [], otherDay))).toEqual([]);
  });

  it('skips cancelled sections and reports each pair once', () => {
    const a = item('1', 'A', [meeting('MW', '10:00', '11:00')]);
    const b = item('2', 'B', [meeting('MW', '10:30', '11:30')]);
    const c = { ...item('3', 'C', [meeting('MW', '10:00', '11:00')]), cancelled: true };
    expect(findConflicts([a, b, c])).toHaveLength(1);
  });
});

describe('units', () => {
  it('parses fixed, ranged, decimal, and empty units', () => {
    expect(parseUnits('4')).toEqual({ min: 4, max: 4 });
    expect(parseUnits('1-4')).toEqual({ min: 1, max: 4 });
    expect(parseUnits('2-12')).toEqual({ min: 2, max: 12 });
    expect(parseUnits('1.5')).toEqual({ min: 1.5, max: 1.5 });
    expect(parseUnits('')).toEqual({ min: 0, max: 0 });
  });

  it('sums a plan as a range and words it', () => {
    const r = unitRange(['4', '0', '4', '1-4']);
    expect(r).toEqual({ min: 9, max: 12 });
    expect(formatUnitRange(r)).toBe('9–12 units');
    expect(formatUnitRange({ min: 1, max: 1 })).toBe('1 unit');
    expect(formatUnitRange({ min: 5.5, max: 5.5 })).toBe('5.5 units');
  });
});
