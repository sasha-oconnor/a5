/**
 * Department codes contain spaces, "&" and "/" ("I&C SCI", "CRM/LAW"), which make ugly or
 * broken URL segments. Neither "_" nor "-" appears in any UCI department code, so this
 * mapping reverses exactly: "I&C SCI" <-> "I&C_SCI", "CRM/LAW" <-> "CRM-LAW".
 */
export function deptToSlug(dept: string): string {
  return dept.trim().replaceAll(' ', '_').replaceAll('/', '-');
}

export function slugToDept(slug: string): string {
  return slug.replaceAll('_', ' ').replaceAll('-', '/');
}

/** Anteater course ids drop the spaces: "I&C SCI" + "33" -> "I&CSCI33". */
export function courseId(dept: string, courseNumber: string): string {
  return `${dept.replaceAll(' ', '')}${courseNumber}`;
}

/** Router commands for a course page. */
export function courseLink(dept: string, courseNumber: string): string[] {
  return ['/course', deptToSlug(dept), courseNumber];
}
