import { buildIcs, escapeText, firstMeetingDate, foldLine, type IcsSection } from './ics';
import { holidaysFor } from './holidays';
import { parseDays } from './schedule';

const section = (code: string, days: string, start: number, end: number, extra: Partial<IcsSection> = {}): IcsSection => ({
  code,
  courseKey: `C${code}`,
  summary: `COMPSCI 161 Lecture ${code}`,
  title: 'Design and Analysis of Algorithms',
  instructors: ['Shindler, M.'],
  meetings: [{ tba: false, days: parseDays(days), start, end, rooms: ['BS3 1200'] }],
  final: { kind: 'none' },
  finalSummary: 'Final exam: COMPSCI 161',
  ...extra,
});

const winter = {
  calendarName: 'Quarterdeck: Winter 2027 (Plan A)',
  termKey: '2027-Winter',
  instructionStart: '2027-01-04',
  instructionEnd: '2027-03-12',
  holidays: holidaysFor('2027-Winter'),
  now: new Date('2026-12-07T05:00:00Z'),
};

const unfold = (text: string) => text.replace(/\r\n /g, '');

describe('firstMeetingDate', () => {
  it('finds the first class day on or after the first day of instruction', () => {
    expect(firstMeetingDate('2027-01-04', ['M', 'W', 'F'])).toBe('2027-01-04'); // Monday
    expect(firstMeetingDate('2027-01-04', ['Tu', 'Th'])).toBe('2027-01-05');
    expect(firstMeetingDate('2027-01-04', ['F'])).toBe('2027-01-08');
  });
});

describe('buildIcs', () => {
  const result = buildIcs({
    ...winter,
    sections: [
      section('34220', 'MWF', 15 * 60, 15 * 60 + 50, {
        final: { kind: 'scheduled', date: '2027-03-15', start: 16 * 60, end: 18 * 60, rooms: ['ELH 100'] },
      }),
      section('34230', 'TuTh', 14 * 60, 15 * 60 + 20),
      { ...section('34299', 'M', 0, 0), meetings: [{ tba: true, days: [], start: 0, end: 0, rooms: [] }] },
    ],
  });
  const text = unfold(result.text);

  it('uses CRLF line endings and folds every line to 75 octets', () => {
    expect(result.text.endsWith('\r\n')).toBe(true);
    expect(result.text.replace(/\r\n/g, '')).not.toContain('\n');
    for (const line of result.text.split('\r\n')) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
  });

  it('includes a Pacific time zone with daylight saving rules', () => {
    expect(text).toContain('BEGIN:VTIMEZONE\r\nTZID:America/Los_Angeles');
    expect(text).toContain('RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU');
  });

  it('repeats Mon/Wed/Fri classes until the end of instruction and skips Monday holidays', () => {
    expect(text).toContain('DTSTART;TZID=America/Los_Angeles:20270104T150000');
    expect(text).toContain('DTEND;TZID=America/Los_Angeles:20270104T155000');
    expect(text).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR;UNTIL=20270313T075959Z');
    expect(text).toContain('EXDATE;TZID=America/Los_Angeles:20270118T150000,20270215T150000');
  });

  it('does not add holiday exclusions to days a class never meets', () => {
    const block = text.split('BEGIN:VEVENT').find((b) => b.includes('34230-m0'))!;
    expect(block).toContain('DTSTART;TZID=America/Los_Angeles:20270105T140000');
    expect(block).not.toContain('EXDATE');
  });

  it('adds the final exam as a single event', () => {
    const block = text.split('BEGIN:VEVENT').find((b) => b.includes('-final@'))!;
    expect(block).toContain('SUMMARY:Final exam: COMPSCI 161');
    expect(block).toContain('DTSTART;TZID=America/Los_Angeles:20270315T160000');
    expect(block).not.toContain('RRULE');
  });

  it('counts events and the meetings it had to leave out', () => {
    expect(result.events).toBe(3);
    expect(result.skippedTba).toBe(1);
  });
});

describe('text helpers', () => {
  it('escapes commas, semicolons, backslashes, and newlines', () => {
    expect(escapeText('Shindler, M.; room\\2\nline')).toBe('Shindler\\, M.\\; room\\\\2\\nline');
  });

  it('never splits a multi-byte character when folding', () => {
    const folded = foldLine(`DESCRIPTION:${'é'.repeat(60)}`);
    for (const part of folded.split('\r\n')) expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75);
    expect(folded.replace(/\r\n /g, '')).toBe(`DESCRIPTION:${'é'.repeat(60)}`);
  });
});
