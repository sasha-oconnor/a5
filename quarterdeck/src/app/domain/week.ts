import type { PlannedSection } from './plan';
import { type Conflict, DAY_ORDER } from './schedule';
import type { DayCode } from './types';
import { sectionTypeLabel } from './websoc';

/** One weekly meeting of a planned section, on one day of the week. */
export interface WeekItem {
  id: string;
  code: string;
  courseId: string;
  course: string; // "COMPSCI 161"
  dept: string; // "COMPSCI"
  number: string; // "161"
  part: string; // "Lecture A"
  start: number;
  end: number;
  rooms: readonly string[];
  colorIndex: number;
  /** The other meetings this one overlaps, by name ("STATS 67 Lecture A"). */
  overlaps: string[];
  /** Overlapping meetings sit side by side: this one is column `lane` of `lanes`. */
  lane: number;
  lanes: number;
}

export interface WeekDay {
  day: DayCode;
  items: WeekItem[];
}

export interface WeekLayout {
  days: WeekDay[];
  /** First and last hour on the grid (minutes after midnight): the plan's classes, at least 5 hours. */
  start: number;
  end: number;
  /** Sections with a meeting that has no set day or time (online, arranged, TBA). */
  unscheduled: PlannedSection[];
}

export type WeekDraft = Omit<WeekItem, 'overlaps' | 'lane' | 'lanes'>;

const WEEKDAYS: readonly DayCode[] = ['M', 'Tu', 'W', 'Th', 'F'];
/** An empty week shows a normal class day. */
const EMPTY_RANGE = { start: 8 * 60, end: 17 * 60 };
/** Fewer hours than this makes a squat grid, so short days get padded after the last class. */
const MIN_SPAN = 5 * 60;

/**
 * Orders one day's meetings and gives overlapping ones side-by-side lanes. Meetings that
 * overlap (directly or through a chain) form a cluster, and every meeting in a cluster shares
 * its lane count, so blocks line up. Back-to-back meetings don't overlap.
 */
export function placeDay(drafts: readonly WeekDraft[]): WeekItem[] {
  const sorted = [...drafts].sort((a, b) => a.start - b.start || a.end - b.end || a.course.localeCompare(b.course));
  const placed: WeekItem[] = [];
  let cluster: WeekItem[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;

  const close = () => {
    for (const item of cluster) item.lanes = laneEnds.length;
    cluster = [];
    laneEnds = [];
  };

  for (const d of sorted) {
    if (d.start >= clusterEnd) close();
    let lane = laneEnds.findIndex((end) => end <= d.start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(d.end);
    } else {
      laneEnds[lane] = d.end;
    }
    const item: WeekItem = { ...d, overlaps: [], lane, lanes: 1 };
    cluster.push(item);
    placed.push(item);
    clusterEnd = Math.max(clusterEnd, d.end);
  }
  close();

  for (const a of placed) {
    const names = new Set<string>();
    for (const b of placed) {
      if (a !== b && a.code !== b.code && a.start < b.end && b.start < a.end) names.add(`${b.course} ${b.part}`);
    }
    a.overlaps = [...names];
  }
  return placed;
}

/** A plan's meetings laid out by day: Monday to Friday always, weekends only when used. */
export function buildWeek(sections: readonly PlannedSection[]): WeekLayout {
  const drafts = new Map<DayCode, WeekDraft[]>();
  const unscheduled: PlannedSection[] = [];

  for (const s of sections) {
    if (s.cancelled) continue;
    let timeless = s.meetings.length === 0;
    s.meetings.forEach((m, i) => {
      if (m.tba || m.days.length === 0 || m.end <= m.start) {
        timeless = true;
        return;
      }
      for (const day of m.days) {
        const list = drafts.get(day) ?? [];
        list.push({
          id: `${s.code}-${i}-${day}`,
          code: s.code,
          courseId: s.courseId,
          course: `${s.dept} ${s.number}`,
          dept: s.dept,
          number: s.number,
          part: `${sectionTypeLabel(s.type)} ${s.num}`,
          start: m.start,
          end: m.end,
          rooms: m.rooms,
          colorIndex: s.colorIndex,
        });
        drafts.set(day, list);
      }
    });
    if (timeless) unscheduled.push(s);
  }

  const days = DAY_ORDER.filter((d) => WEEKDAYS.includes(d) || drafts.has(d)).map((day) => ({
    day,
    items: placeDay(drafts.get(day) ?? []),
  }));
  const items = days.flatMap((d) => d.items);
  if (!items.length) return { days, ...EMPTY_RANGE, unscheduled };
  let start = Math.floor(Math.min(...items.map((i) => i.start)) / 60) * 60;
  let end = Math.ceil(Math.max(...items.map((i) => i.end)) / 60) * 60;
  if (end - start < MIN_SPAN) {
    end = Math.min(24 * 60, start + MIN_SPAN);
    start = Math.max(0, end - MIN_SPAN);
  }
  return { days, start, end, unscheduled };
}

/**
 * How wide the narrowest block in the time grid would be, in rem, for a grid whose content box
 * is `width` rem wide. Mirrors the grid's columns: a 3.5rem hour gutter, each day with classes
 * as wide as its most side-by-side lanes (1fr each), and days off at least 4.5rem or 0.5fr.
 * Blocks sit 6px (0.375rem) inside their lane.
 */
export function gridBlockWidth(week: WeekLayout, width: number): number {
  const busy = week.days.filter((d) => d.items.length);
  const lanes = busy.reduce((n, d) => n + Math.max(...d.items.map((i) => i.lanes)), 0);
  if (!lanes) return Infinity;
  const off = week.days.length - busy.length;
  const room = width - 3.5;
  let fr = room / (lanes + off * 0.5);
  if (off && fr * 0.5 < 4.5) fr = (room - off * 4.5) / lanes;
  return fr - 0.375;
}

/** 480 -> "8 am", 720 -> "12 pm", 780 -> "1 pm" */
export function hourLabel(min: number): string {
  const h24 = Math.floor(min / 60) % 24;
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h} ${h24 < 12 ? 'am' : 'pm'}`;
}

/** One course's final exam, as the finals list shows it. */
export interface FinalItem {
  courseId: string;
  course: string; // "COMPSCI 161"
  title: string;
  colorIndex: number;
  kind: 'scheduled' | 'tba' | 'none';
  date?: string;
  start?: number;
  end?: number;
  rooms: readonly string[];
  /** Other courses whose final is at the same time. */
  clashes: string[];
}

const KIND_ORDER = { scheduled: 0, tba: 1, none: 2 } as const;

/**
 * One final per course (a lecture and its discussion share one), soonest first. Courses with a
 * time to be announced come next, then courses that list no final.
 */
export function finalsFor(sections: readonly PlannedSection[], conflicts: readonly Conflict[]): FinalItem[] {
  const byCourse = new Map<string, PlannedSection[]>();
  for (const s of sections) {
    if (s.cancelled) continue;
    byCourse.set(s.courseId, [...(byCourse.get(s.courseId) ?? []), s]);
  }
  const courseOf = new Map(sections.map((s) => [s.code, s]));
  const clashes = new Map<string, Set<string>>();
  for (const c of conflicts) {
    if (c.kind !== 'final') continue;
    const a = courseOf.get(c.a);
    const b = courseOf.get(c.b);
    if (!a || !b) continue;
    clashes.set(a.courseId, (clashes.get(a.courseId) ?? new Set()).add(`${b.dept} ${b.number}`));
    clashes.set(b.courseId, (clashes.get(b.courseId) ?? new Set()).add(`${a.dept} ${a.number}`));
  }

  const items: FinalItem[] = [];
  for (const [courseId, list] of byCourse) {
    const pick =
      list.find((s) => s.final.kind === 'scheduled') ?? list.find((s) => s.final.kind === 'tba') ?? list[0];
    const f = pick.final;
    items.push({
      courseId,
      course: `${pick.dept} ${pick.number}`,
      title: pick.title,
      colorIndex: pick.colorIndex,
      kind: f.kind,
      date: f.date,
      start: f.start,
      end: f.end,
      rooms: f.rooms ?? [],
      clashes: [...(clashes.get(courseId) ?? [])],
    });
  }
  return items.sort(
    (a, b) =>
      KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
      (a.date ?? '').localeCompare(b.date ?? '') ||
      (a.start ?? 0) - (b.start ?? 0) ||
      a.course.localeCompare(b.course),
  );
}
