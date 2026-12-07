import { DAY_ICS, DAY_INDEX, DAY_ORDER } from './schedule';
import type { DayCode, FinalExam, Meeting } from './types';

/**
 * Builds an RFC 5545 calendar file: one weekly recurring event per class meeting (from the first
 * meeting on or after the first day of instruction until the last day, skipping UCI holidays) and
 * one event per final exam. Times are Pacific, with a VTIMEZONE so daylight saving (which starts
 * during Winter finals week) lands correctly in Google, Apple, and Outlook calendars.
 */

export interface IcsSection {
  code: string;
  courseKey: string;
  summary: string; // "COMPSCI 161 Lecture A"
  title: string; // "Design and Analysis of Algorithms"
  instructors: string[];
  meetings: Meeting[];
  final: FinalExam;
  finalSummary: string; // "Final exam: COMPSCI 161"
}

export interface IcsInput {
  calendarName: string;
  termKey: string; // "2027-Winter"
  instructionStart: string; // YYYY-MM-DD
  instructionEnd: string;
  holidays: readonly string[];
  sections: readonly IcsSection[];
  now?: Date;
}

export interface IcsResult {
  text: string;
  events: number;
  skippedTba: number;
}

const TZID = 'America/Los_Angeles';

const VTIMEZONE = [
  'BEGIN:VTIMEZONE',
  `TZID:${TZID}`,
  `X-LIC-LOCATION:${TZID}`,
  'BEGIN:DAYLIGHT',
  'TZOFFSETFROM:-0800',
  'TZOFFSETTO:-0700',
  'TZNAME:PDT',
  'DTSTART:19700308T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU',
  'END:DAYLIGHT',
  'BEGIN:STANDARD',
  'TZOFFSETFROM:-0700',
  'TZOFFSETTO:-0800',
  'TZNAME:PST',
  'DTSTART:19701101T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU',
  'END:STANDARD',
  'END:VTIMEZONE',
];

function parseIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function formatIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const d = parseIso(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return formatIso(d);
}

export function weekdayOf(iso: string): number {
  return parseIso(iso).getUTCDay();
}

/** The first date on or after `start` that falls on one of `days`. */
export function firstMeetingDate(start: string, days: readonly DayCode[]): string | null {
  const wanted = new Set(days.map((d) => DAY_INDEX[d]));
  for (let i = 0; i < 7; i++) {
    const date = addDays(start, i);
    if (wanted.has(weekdayOf(date))) return date;
  }
  return null;
}

function hhmmss(minutes: number): string {
  const h = String(Math.floor(minutes / 60)).padStart(2, '0');
  const m = String(minutes % 60).padStart(2, '0');
  return `${h}${m}00`;
}

/** Local (TZID) date-time: 20270104T150000 */
export function localStamp(iso: string, minutes: number): string {
  return `${iso.replaceAll('-', '')}T${hhmmss(minutes)}`;
}

export function utcStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

/** Escapes TEXT values: backslash, semicolon, comma, newline. */
export function escapeText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

const encoder = new TextEncoder();

/** Folds a content line at 75 octets (UTF-8), never splitting a character. */
export function foldLine(line: string): string {
  if (encoder.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let current = '';
  let bytes = 0;
  let limit = 75;
  for (const ch of line) {
    const size = encoder.encode(ch).length;
    if (bytes + size > limit) {
      parts.push(current);
      current = '';
      bytes = 0;
      limit = 74; // continuation lines begin with one space
    }
    current += ch;
    bytes += size;
  }
  parts.push(current);
  return parts.join('\r\n ');
}

function describe(s: IcsSection): string {
  const lines = [s.title];
  if (s.instructors.length) lines.push(`Instructor: ${s.instructors.join('; ')}`);
  lines.push(`Section code ${s.code}`);
  lines.push('Planned with Quarterdeck. Check WebReg for the final word.');
  return lines.join('\n');
}

export function buildIcs(input: IcsInput): IcsResult {
  const now = input.now ?? new Date();
  const stamp = utcStamp(now);
  const until = `${addDays(input.instructionEnd, 1).replaceAll('-', '')}T075959Z`; // end of the last day, Pacific
  const holidaySet = new Set(input.holidays);
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Quarterdeck//UCI quarter planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(input.calendarName)}`,
    `X-WR-TIMEZONE:${TZID}`,
    ...VTIMEZONE,
  ];
  let events = 0;
  let skippedTba = 0;
  const finalsSeen = new Set<string>();

  for (const s of input.sections) {
    s.meetings.forEach((m, index) => {
      if (m.tba || m.days.length === 0) {
        skippedTba++;
        return;
      }
      const first = firstMeetingDate(input.instructionStart, m.days);
      if (!first || first > input.instructionEnd) return;
      const meetingWeekdays = new Set(m.days.map((d) => DAY_INDEX[d]));
      const skipped = [...holidaySet]
        .filter((h) => h >= first && h <= input.instructionEnd && meetingWeekdays.has(weekdayOf(h)))
        .sort();
      const byDay = DAY_ORDER.filter((d) => m.days.includes(d))
        .map((d) => DAY_ICS[d])
        .join(',');
      lines.push(
        'BEGIN:VEVENT',
        `UID:${input.termKey.toLowerCase()}-${s.code}-m${index}@quarterdeck`,
        `DTSTAMP:${stamp}`,
        `SUMMARY:${escapeText(s.summary)}`,
        `DESCRIPTION:${escapeText(describe(s))}`,
      );
      if (m.rooms.length) lines.push(`LOCATION:${escapeText(m.rooms.join(', '))}`);
      lines.push(
        `DTSTART;TZID=${TZID}:${localStamp(first, m.start)}`,
        `DTEND;TZID=${TZID}:${localStamp(first, m.end)}`,
        `RRULE:FREQ=WEEKLY;BYDAY=${byDay};UNTIL=${until}`,
      );
      if (skipped.length) {
        lines.push(`EXDATE;TZID=${TZID}:${skipped.map((h) => localStamp(h, m.start)).join(',')}`);
      }
      lines.push('END:VEVENT');
      events++;
    });

    const f = s.final;
    if (f.kind === 'scheduled' && f.date && f.start !== undefined && f.end !== undefined) {
      const key = `${s.courseKey}|${f.date}|${f.start}`;
      if (finalsSeen.has(key)) continue;
      finalsSeen.add(key);
      lines.push(
        'BEGIN:VEVENT',
        `UID:${input.termKey.toLowerCase()}-${s.code}-final@quarterdeck`,
        `DTSTAMP:${stamp}`,
        `SUMMARY:${escapeText(s.finalSummary)}`,
        `DESCRIPTION:${escapeText(describe(s))}`,
      );
      if (f.rooms?.length) lines.push(`LOCATION:${escapeText(f.rooms.join(', '))}`);
      lines.push(
        `DTSTART;TZID=${TZID}:${localStamp(f.date, f.start)}`,
        `DTEND;TZID=${TZID}:${localStamp(f.date, f.end)}`,
        'END:VEVENT',
      );
      events++;
    }
  }

  lines.push('END:VCALENDAR');
  return { text: lines.map(foldLine).join('\r\n') + '\r\n', events, skippedTba };
}
