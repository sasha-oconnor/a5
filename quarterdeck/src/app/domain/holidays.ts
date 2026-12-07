/**
 * UCI administrative holidays that fall during instruction, so classes don't meet.
 * Source: UCI Registrar, 2026-2027 quarterly calendar
 * https://reg.uci.edu/calendars/quarterly/2026-2027/quarterly26-27.html (checked Dec 6, 2026).
 * Farmworkers Day (Mar 26, 2027) falls during spring break, so it is not listed.
 */
export interface Holiday {
  date: string; // YYYY-MM-DD
  name: string;
}

export const HOLIDAYS: Readonly<Record<string, readonly Holiday[]>> = {
  '2026-Fall': [
    { date: '2026-11-11', name: 'Veterans Day' },
    { date: '2026-11-26', name: 'Thanksgiving' },
    { date: '2026-11-27', name: 'Day after Thanksgiving' },
  ],
  '2027-Winter': [
    { date: '2027-01-18', name: 'Martin Luther King Jr. Day' },
    { date: '2027-02-15', name: "Presidents' Day" },
  ],
  '2027-Spring': [{ date: '2027-05-31', name: 'Memorial Day' }],
};

/** Holidays with no classes during a term's instruction, oldest first. */
export function holidayListFor(termKey: string): readonly Holiday[] {
  return HOLIDAYS[termKey] ?? [];
}

/** Just the dates, for calendar exports. */
export function holidaysFor(termKey: string): readonly string[] {
  return holidayListFor(termKey).map((h) => h.date);
}
