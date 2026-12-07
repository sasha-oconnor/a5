import { type PlannedSection, asSchedulable } from './plan';
import { findConflicts } from './schedule';
import type { DayCode, FinalExam, Meeting } from './types';
import { type WeekDraft, type WeekLayout, buildWeek, finalsFor, gridBlockWidth, hourLabel, placeDay } from './week';

function draft(code: string, start: number, end: number): WeekDraft {
  return { id: code, code, courseId: code, course: `C ${code}`, dept: 'C', number: code, part: 'Lecture A', start, end, rooms: [], colorIndex: 0 };
}

function meeting(days: DayCode[], start: number, end: number, tba = false): Meeting {
  return { tba, days, start, end, rooms: ['SSPA 1100'] };
}

function planned(
  code: string,
  dept: string,
  number: string,
  meetings: Meeting[],
  final: FinalExam = { kind: 'none' },
  extra: Partial<PlannedSection> = {},
): PlannedSection {
  return {
    code,
    type: 'Lec',
    num: 'A',
    units: '4',
    instructors: [],
    meetings,
    final,
    status: 'open',
    cancelled: false,
    max: 100,
    enrolled: 50,
    waitlist: null,
    waitlistCap: null,
    restrictions: '',
    comment: '',
    updatedAt: '',
    courseId: `${dept}${number}`,
    dept,
    number,
    title: `${dept} ${number} title`,
    shortTitle: '',
    colorIndex: 0,
    addedAt: 0,
    ...extra,
  };
}

describe('week layout', () => {
  it('keeps separate and back-to-back meetings in one lane', () => {
    const placed = placeDay([draft('b', 600, 650), draft('a', 540, 600)]);
    expect(placed.map((p) => [p.code, p.lane, p.lanes])).toEqual([
      ['a', 0, 1],
      ['b', 0, 1],
    ]);
    expect(placed.every((p) => p.overlaps.length === 0)).toBe(true);
  });

  it('puts overlapping meetings side by side and names what they overlap', () => {
    const placed = placeDay([draft('a', 540, 620), draft('b', 600, 650), draft('c', 630, 700), draft('d', 800, 850)]);
    const by = Object.fromEntries(placed.map((p) => [p.code, p]));
    // a overlaps b; b overlaps c; a and c don't touch, so c reuses a's lane.
    expect([by['a'].lane, by['b'].lane, by['c'].lane]).toEqual([0, 1, 0]);
    expect([by['a'].lanes, by['b'].lanes, by['c'].lanes, by['d'].lanes]).toEqual([2, 2, 2, 1]);
    expect(by['b'].overlaps).toEqual(['C a Lecture A', 'C c Lecture A']);
    expect(by['d'].overlaps).toEqual([]);
  });

  it('shows Monday to Friday, adds weekends only when used, and lists sections with no set time', () => {
    const week = buildWeek([
      planned('10000', 'COMPSCI', '161', [meeting(['M', 'W', 'F'], 900, 950)]),
      planned('20000', 'ART', '1', [meeting(['Sa'], 600, 720)]),
      planned('30000', 'WRITING', '39C', [meeting([], 0, 0, true)]),
      planned('40000', 'MATH', '2B', [meeting(['Tu'], 480, 530)], { kind: 'none' }, { cancelled: true }),
    ]);
    expect(week.days.map((d) => d.day)).toEqual(['M', 'Tu', 'W', 'Th', 'F', 'Sa']);
    expect(week.days.find((d) => d.day === 'Tu')!.items).toEqual([]);
    expect(week.unscheduled.map((s) => s.code)).toEqual(['30000']);
    expect([week.start, week.end]).toEqual([10 * 60, 16 * 60]);
  });

  it('shows at least five hours, and a normal day when nothing has a time', () => {
    const one = buildWeek([planned('10000', 'COMPSCI', '161', [meeting(['M'], 15 * 60, 15 * 60 + 50)])]);
    expect([one.start, one.end]).toEqual([15 * 60, 20 * 60]);
    const late = buildWeek([planned('10000', 'COMPSCI', '161', [meeting(['M'], 22 * 60, 23 * 60 + 50)])]);
    expect([late.start, late.end]).toEqual([19 * 60, 24 * 60]);
    const none = buildWeek([planned('30000', 'WRITING', '39C', [meeting([], 0, 0, true)])]);
    expect([none.start, none.end]).toEqual([8 * 60, 17 * 60]);
  });

  it('stretches the hours to fit early and late classes', () => {
    const week = buildWeek([planned('10000', 'COMPSCI', '161', [meeting(['M'], 7 * 60 + 30, 8 * 60 + 20), meeting(['Th'], 19 * 60, 20 * 60 + 50)])]);
    expect([week.start, week.end]).toEqual([7 * 60, 21 * 60]);
  });

  it('labels hours plainly', () => {
    expect([480, 720, 780, 0].map(hourLabel)).toEqual(['8 am', '12 pm', '1 pm', '12 am']);
  });
});

describe('finals list', () => {
  const final = (date: string, start: number): FinalExam => ({ kind: 'scheduled', date, start, end: start + 120, rooms: ['HIB 100'] });

  it('lists one final per course, soonest first, then to-be-announced, then none', () => {
    const sections = [
      planned('10000', 'COMPSCI', '161', [], final('2027-03-17', 480)),
      planned('10001', 'COMPSCI', '161', [], { kind: 'none' }, { type: 'Dis', num: 'A1' }),
      planned('20000', 'STATS', '67', [], { kind: 'tba' }),
      planned('30000', 'WRITING', '39C', [], { kind: 'none' }),
      planned('40000', 'MATH', '2B', [], final('2027-03-15', 600)),
    ];
    expect(finalsFor(sections, []).map((f) => [f.course, f.kind])).toEqual([
      ['MATH 2B', 'scheduled'],
      ['COMPSCI 161', 'scheduled'],
      ['STATS 67', 'tba'],
      ['WRITING 39C', 'none'],
    ]);
  });

  it('marks finals at the same time on both courses', () => {
    const sections = [
      planned('10000', 'COMPSCI', '161', [], final('2027-03-15', 480)),
      planned('20000', 'STATS', '67', [], final('2027-03-15', 540)),
    ];
    const finals = finalsFor(sections, findConflicts(sections.map(asSchedulable)));
    expect(finals.map((f) => f.clashes)).toEqual([['STATS 67'], ['COMPSCI 161']]);
  });
});

describe('gridBlockWidth', () => {
  // Three lanes on Mon and Wed, two on Fri, Tue and Thu off: the sample plan's week.
  const day = (d: DayCode, lanes: number) => ({
    day: d,
    items: placeDay(Array.from({ length: lanes }, (_, k) => draft(`${d}${k}`, 900, 950))),
  });
  const week: WeekLayout = {
    days: [day('M', 3), { day: 'Tu', items: [] }, day('W', 3), { day: 'Th', items: [] }, day('F', 2)],
    start: 840,
    end: 1140,
    unscheduled: [],
  };

  it('matches the grid the browser lays out (measured in px at 16px per rem)', () => {
    expect(gridBlockWidth(week, 1100 / 16) * 16).toBeCloseTo(106.5, 0); // 1280px window
    expect(gridBlockWidth(week, 908 / 16) * 16).toBeCloseTo(82.5, 0); // 1024px window
    expect(gridBlockWidth(week, 652 / 16) * 16).toBeCloseTo(50.5, 0); // 768px window
  });

  it('gives days off half a lane once that is wider than 4.5rem', () => {
    const wide = gridBlockWidth(week, 200);
    expect(wide).toBeCloseTo((200 - 3.5) / 9 - 0.375, 5);
  });

  it('is unlimited for a week with no classes', () => {
    expect(gridBlockWidth({ days: [{ day: 'M', items: [] }], start: 480, end: 1020, unscheduled: [] }, 40)).toBe(Infinity);
  });
});
