/**
 * UCI administrative holidays that fall during instruction, so classes don't meet.
 * Source: UCI Registrar, 2026-2027 quarterly calendar
 * https://reg.uci.edu/calendars/quarterly/2026-2027/quarterly26-27.html (checked Dec 6, 2026).
 * Farmworkers Day (Mar 26, 2027) falls during spring break, so it is not listed.
 */
export const HOLIDAYS: Readonly<Record<string, readonly string[]>> = {
  '2026-Fall': ['2026-11-11', '2026-11-26', '2026-11-27'], // Veterans Day, Thanksgiving
  '2027-Winter': ['2027-01-18', '2027-02-15'], // Martin Luther King Jr. Day, Presidents' Day
  '2027-Spring': ['2027-05-31'], // Memorial Day
};

export function holidaysFor(termKey: string): readonly string[] {
  return HOLIDAYS[termKey] ?? [];
}
