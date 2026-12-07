import type { DayCode, FinalExam, Meeting } from './types';

export const DAY_ORDER: readonly DayCode[] = ['M', 'Tu', 'W', 'Th', 'F', 'Sa', 'Su'];

export const DAY_SHORT: Record<DayCode, string> = {
  M: 'Mon',
  Tu: 'Tue',
  W: 'Wed',
  Th: 'Thu',
  F: 'Fri',
  Sa: 'Sat',
  Su: 'Sun',
};

export const DAY_LONG: Record<DayCode, string> = {
  M: 'Monday',
  Tu: 'Tuesday',
  W: 'Wednesday',
  Th: 'Thursday',
  F: 'Friday',
  Sa: 'Saturday',
  Su: 'Sunday',
};

/** iCalendar BYDAY codes */
export const DAY_ICS: Record<DayCode, string> = { M: 'MO', Tu: 'TU', W: 'WE', Th: 'TH', F: 'FR', Sa: 'SA', Su: 'SU' };

/** JS getUTCDay() index for each day */
export const DAY_INDEX: Record<DayCode, number> = { Su: 0, M: 1, Tu: 2, W: 3, Th: 4, F: 5, Sa: 6 };

/** "MTuWThF" -> ['M','Tu','W','Th','F']. Two-letter codes are matched before one-letter ones. */
export function parseDays(days: string): DayCode[] {
  const found = new Set((days.match(/Su|Sa|Tu|Th|M|W|F/g) ?? []) as DayCode[]);
  return DAY_ORDER.filter((d) => found.has(d));
}

export function toMinutes(t: { hour: number; minute: number }): number {
  return t.hour * 60 + t.minute;
}

function clockParts(min: number): { h: number; m: string; period: 'am' | 'pm' } {
  const h24 = Math.floor(min / 60) % 24;
  const period = h24 < 12 ? 'am' : 'pm';
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return { h, m: String(min % 60).padStart(2, '0'), period };
}

/** 840 -> "2:00 pm" */
export function formatClock(min: number): string {
  const p = clockParts(min);
  return `${p.h}:${p.m} ${p.period}`;
}

/** 840, 920 -> "2:00–3:20 pm"; 660, 740 -> "11:00 am–12:20 pm" */
export function formatTimeRange(start: number, end: number): string {
  const a = clockParts(start);
  const b = clockParts(end);
  const left = a.period === b.period ? `${a.h}:${a.m}` : `${a.h}:${a.m} ${a.period}`;
  return `${left}–${b.h}:${b.m} ${b.period}`;
}

/** Screen-reader friendly: "2:00 to 3:20 pm" */
export function spokenTimeRange(start: number, end: number): string {
  return formatTimeRange(start, end).replace('–', ' to ');
}

/** ['M','W','F'] -> "Mon, Wed, Fri" (short) or "Monday, Wednesday, Friday" (long) */
export function formatDays(days: readonly DayCode[], style: 'short' | 'long' = 'short'): string {
  const names = style === 'short' ? DAY_SHORT : DAY_LONG;
  return days.map((d) => names[d]).join(', ');
}

export function sharedDays(a: Meeting, b: Meeting): DayCode[] {
  return a.days.filter((d) => b.days.includes(d));
}

/** True when two timed meetings share a day and their times overlap. Back-to-back is fine. */
export function meetingsOverlap(a: Meeting, b: Meeting): boolean {
  if (a.tba || b.tba) return false;
  return sharedDays(a, b).length > 0 && a.start < b.end && b.start < a.end;
}

export function finalsOverlap(a: FinalExam, b: FinalExam): boolean {
  return (
    a.kind === 'scheduled' &&
    b.kind === 'scheduled' &&
    !!a.date &&
    a.date === b.date &&
    a.start !== undefined &&
    a.end !== undefined &&
    b.start !== undefined &&
    b.end !== undefined &&
    a.start < b.end &&
    b.start < a.end
  );
}

/** Anything that can sit in a week: a planned section or a search result. */
export interface Schedulable {
  key: string; // section code
  courseKey: string; // course id, e.g. COMPSCI161
  meetings: Meeting[];
  final: FinalExam;
  cancelled?: boolean;
}

export interface Conflict {
  kind: 'class' | 'final';
  a: string; // section code
  b: string; // section code
  days: DayCode[];
  start: number;
  end: number;
  date?: string;
}

/** Every class-time and final-exam clash between two sections. */
export function conflictsBetween(a: Schedulable, b: Schedulable): Conflict[] {
  if (a.key === b.key || a.cancelled || b.cancelled) return [];
  const out: Conflict[] = [];
  for (const ma of a.meetings) {
    for (const mb of b.meetings) {
      if (meetingsOverlap(ma, mb)) {
        out.push({
          kind: 'class',
          a: a.key,
          b: b.key,
          days: sharedDays(ma, mb),
          start: Math.max(ma.start, mb.start),
          end: Math.min(ma.end, mb.end),
        });
      }
    }
  }
  // Two sections of the same course share one final, so only different courses can clash.
  if (a.courseKey !== b.courseKey && finalsOverlap(a.final, b.final)) {
    out.push({
      kind: 'final',
      a: a.key,
      b: b.key,
      days: [],
      start: Math.max(a.final.start!, b.final.start!),
      end: Math.min(a.final.end!, b.final.end!),
      date: a.final.date,
    });
  }
  return out;
}

/** All clashes inside a plan, each pair reported once. */
export function findConflicts(items: readonly Schedulable[]): Conflict[] {
  const out: Conflict[] = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      out.push(...conflictsBetween(items[i], items[j]));
    }
  }
  return out;
}

/** "4" -> 4..4, "1-4" -> 1..4, "1.5" -> 1.5..1.5, "" -> 0..0 */
export function parseUnits(units: string): { min: number; max: number } {
  const m = /^\s*(\d+(?:\.\d+)?)(?:\s*-\s*(\d+(?:\.\d+)?))?\s*$/.exec(units ?? '');
  if (!m) return { min: 0, max: 0 };
  const min = Number(m[1]);
  const max = m[2] ? Number(m[2]) : min;
  return { min, max };
}

export function unitRange(units: readonly string[]): { min: number; max: number } {
  return units.reduce(
    (acc, u) => {
      const r = parseUnits(u);
      return { min: acc.min + r.min, max: acc.max + r.max };
    },
    { min: 0, max: 0 },
  );
}

/** {12,12} -> "12 units"; {12,16} -> "12–16 units"; {1,1} -> "1 unit" */
export function formatUnitRange(r: { min: number; max: number }): string {
  const n = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(1));
  if (r.min === r.max) return `${n(r.min)} ${r.min === 1 ? 'unit' : 'units'}`;
  return `${n(r.min)}–${n(r.max)} units`;
}

/** "2027-03-18" -> "Thu, Mar 18" */
export function formatDate(iso: string, style: 'short' | 'long' = 'short'): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    weekday: style === 'short' ? 'short' : 'long',
    month: style === 'short' ? 'short' : 'long',
    day: 'numeric',
  });
}
