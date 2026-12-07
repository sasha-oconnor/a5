// Raw response shapes from the Anteater API v2 REST endpoints, as observed Dec 2026.
// Numbers that WebSoc sends as strings stay strings here; domain/websoc.ts normalizes them.

export type Quarter = 'Fall' | 'Winter' | 'Spring' | 'Summer1' | 'Summer10wk' | 'Summer2';

export interface ApiEnvelope<T> {
  ok: boolean;
  data?: T;
  message?: string;
}

export interface ApiTerm {
  year: string;
  quarter: Quarter;
  shortName: string; // "2027 Winter"
  longName: string; // "2027 Winter Quarter"
}

export interface ApiDepartment {
  deptCode: string; // "I&C SCI"
  deptName: string; // "Information and Computer Science"
}

export interface ApiTime {
  hour: number;
  minute: number;
}

export type ApiMeeting =
  | { timeIsTBA: true }
  | { timeIsTBA: false; bldg: string[]; days: string; startTime: ApiTime; endTime: ApiTime };

export interface ApiFinalExam {
  examStatus: 'SCHEDULED_FINAL' | 'NO_FINAL' | 'TBA_FINAL' | string;
  dayOfWeek?: string;
  month?: number; // 0-based! 2 = March
  day?: number;
  startTime?: ApiTime;
  endTime?: ApiTime;
  bldg?: string[];
}

export interface ApiSection {
  sectionCode: string;
  sectionType: string; // Lec | Dis | Lab | Sem | Tut | Res | ...
  sectionNum: string;
  units: string; // "4", "0", "1-4", "2-12", "1.5"
  instructors: string[]; // "SHINDLER, M." or "STAFF"
  meetings: ApiMeeting[];
  finalExam: ApiFinalExam;
  maxCapacity: string;
  numCurrentlyEnrolled: { totalEnrolled: string; sectionEnrolled: string };
  numOnWaitlist: string; // may be ""
  numWaitlistCap: string;
  numRequested: string;
  numNewOnlyReserved: string;
  restrictions: string;
  status: string; // OPEN | Waitl | FULL | NewOnly
  sectionComment: string;
  isCancelled: boolean;
  updatedAt: string;
  webURL: string;
}

export interface ApiWebsocCourse {
  deptCode: string;
  courseNumber: string;
  courseTitle: string; // registrar abbreviation, e.g. "DES&ANALYS OF ALGOR"
  courseId: string; // "COMPSCI161"
  courseComment: string;
  prerequisiteLink: string;
  updatedAt: string;
  sections: ApiSection[];
}

export interface ApiWebsoc {
  schools: {
    schoolName: string;
    schoolComment: string;
    departments: {
      deptCode: string;
      deptName: string;
      deptComment: string;
      courses: ApiWebsocCourse[];
    }[];
  }[];
}

export interface ApiCourseRef {
  id: string;
  title: string;
  department: string;
  courseNumber: string;
}

export interface ApiCourseInstructor {
  ucinetid: string;
  name: string;
  title: string;
  email: string;
  department: string;
  shortenedNames: string[];
}

/** One node of a prerequisite tree. Groups hold AND / OR / NOT; leaves carry prereqType. */
export type ApiPrereqNode =
  | { AND: ApiPrereqNode[] }
  | { OR: ApiPrereqNode[] }
  | { NOT: ApiPrereqNode[] }
  | { prereqType: 'course'; courseId: string; coreq: boolean; minGrade?: string }
  | { prereqType: 'exam'; examName: string; minGrade?: string }
  | { prereqType: 'standing'; standing?: { type: string; value?: string }; type?: string; value?: string }
  | { prereqType: 'affiliation'; affiliation?: { type: string; value?: string }; type?: string; value?: string }
  | Record<string, never>;

export interface ApiCatalogCourse {
  id: string; // "COMPSCI161"
  department: string;
  departmentName: string;
  courseNumber: string;
  courseNumeric: number;
  school: string;
  title: string;
  courseLevel: string;
  minUnits: number;
  maxUnits: number;
  description: string;
  prerequisiteText: string;
  prerequisiteTree: ApiPrereqNode;
  prerequisites: ApiCourseRef[];
  dependencies: ApiCourseRef[];
  corequisites: string;
  restriction: string;
  overlap: string;
  concurrent: string;
  sameAs: string;
  gradingOption: string;
  repeatability: string;
  geList: string[];
  geText: string;
  instructors: ApiCourseInstructor[];
  terms: string[]; // "2027 Winter"
}

export interface ApiGradeRow {
  gradeACount: number;
  gradeBCount: number;
  gradeCCount: number;
  gradeDCount: number;
  gradeFCount: number;
  gradePCount: number;
  gradeNPCount: number;
  gradeWCount: number;
  averageGPA: number | null;
  department: string;
  courseNumber: string;
  instructor?: string;
}

export interface ApiTermCalendar {
  year: string;
  quarter: Quarter;
  instructionStart: string; // YYYY-MM-DD
  instructionEnd: string;
  finalsStart: string;
  finalsEnd: string;
  socAvailable: string;
}
