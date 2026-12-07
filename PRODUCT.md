# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Angular 21.2 (standalone components, signals, zoneless, Vitest) in `quarterdeck/`, generated with the Angular CLI. Sasha chose an Angular website over an Ionic app for IN4MTX 133 A5. Version 21 was picked over 22 because 21 runs on Node 20.19+, 22.12+, or 24+, so graders with older Node can still run `npm start`. No UI kit: custom SCSS plus the Angular CDK (`LiveAnnouncer`) and native HTML controls. Persistence is IndexedDB via `idb` 8. Runs locally with `npm start`; no hosting is decided yet (a hosted copy needs Sasha's approval).

## Users

Primary: UC Irvine undergraduates planning next quarter.
- **Enrollment week:** on a laptop, they build a schedule that fits before their enrollment window opens.
- **Between classes:** on a phone, they check seats or remember where their next class is.
- **Includes students who use a screen reader, a keyboard only, or zoomed text.**

Secondary: IN4MTX 133 course staff, who grade A5 against its rubric. They run the app from a zip, resize it with DevTools, read the README, and watch a short demo video.

## Product Purpose

Quarterdeck turns UCI's live schedule of classes into a plan you can trust. Students:
- find sections that fit;
- see how grades went under each instructor;
- get warned about class-time and final-exam conflicts before enrollment;
- keep a Plan A and a Plan B;
- send the finished plan to Google, Apple, or Outlook calendar.

Success means:
- a student goes from "what's offered?" to a conflict-free plan in one sitting;
- the plan is still there next time;
- for the course, full marks on A5 and a case for both bonus points.

## Positioning

Conflict-free, fast. Quarterdeck checks every section against your plan before you add it, and that covers both meeting times and finals. It then exports the result as a real calendar file that skips UCI holidays. Accessibility is how it is built, not the headline: the whole planner works with a screen reader and a keyboard because the schedule is built from lists and announcements, not drag-and-drop.

## Operating Context

- **Data:** the Anteater API (ICS Student Council, https://anteaterapi.com/v2/rest).
  - No key needed, CORS open, 1000 requests/hour per IP.
  - WebSoc for Winter 2027 is live; there are also grade aggregates, the catalog, and the term calendar.
- **Required attribution:** "Data from Anteater API" linking to https://icssc.link/about-anteaterapi wherever API data appears, and search inputs labeled "Search Anteater API for courses".
- **Used at:** enrollment time (Winter 2027 enrollment, late Nov–Dec 2026) and day to day during the quarter.
- **Graded:** in Chrome from a local `npm start`, at DevTools device sizes, with the README and demo video.

## Capabilities and Constraints

- Pages:
  - Find classes: search by department, GE, instructor, or keyword, refined in the browser.
  - Course page: catalog, prerequisites, grades by instructor, this term's sections.
  - My quarter: plans, agenda and week views, conflicts, finals, refresh seats, `.ics` and JSON export/import.
  - About, and not-found.
  - Stretch: an instructor page.
- Plans live only in the browser (IndexedDB) and work offline from saved snapshots.
- Terminology: term, section, lecture/discussion/lab, units, seats, waitlist, final, GE category, plan.
- WebSoc abbreviations (Waitl, Lec, MWF) are always spelled out on screen.
- Assignment constraints:
  - a unique font, color scheme, and one more CSS property used throughout;
  - a re-used component;
  - multiple pages;
  - interactivity;
  - an advanced feature (the API, plus local saving);
  - two design principles (responsive and accessibility).
- Must not reuse A4 code (Ionic sleep tracker "Drift").

## Brand Commitments

- Name: **Quarterdeck** (confirmed).
- Voice: plain, like a helpful upperclassman.
  - Direct and specific, e.g. "This overlaps COMPSCI 161 on Tue/Thu, 2:00–3:20 pm."
  - No jokes in errors.
  - No em dashes in UI copy.
- Binding visual constraints Sasha approved in the plan (recorded, not expanded here):
  - fonts Bricolage Grotesque (display), Atkinson Hyperlegible Next (body), IBM Plex Mono (codes and times);
  - current UC Irvine blue #255799 and gold #FECC07, with gold used only as a fill under ink text;
  - a "registration ticket" treatment used throughout.
- Not affiliated with UCI: use UCI's colors as a student project, never its logos or wordmark.

## Evidence on Hand

- Live Anteater API data (verified Dec 6, 2026). Sample responses are saved as test fixtures in `quarterdeck/src/testing/fixtures/`.
- UCI Registrar 2026-27 calendar holidays: Winter 2027 Jan 18 and Feb 15; Fall 2026 Nov 11 and Nov 26–27; Spring 2027 May 31.
- Absent and must not be invented: testimonials, user counts, usage stats, endorsements by UCI or ICSSC.

## Product Principles

1. **Never let a conflict surprise you.** Fit and conflicts are visible before an action, not after.
2. **The plan is yours and stays put.** Saved locally, works offline, exportable, never sent anywhere.
3. **Same planner for every student.** A screen reader, keyboard, or 400% zoom gets the full product, not a lesser view.
4. **Spell it out.** Full words over registrar shorthand; every number has a label.
5. **Spend API calls like they cost something.** Fetch on intent, cache, and refine in the browser.

## Accessibility & Inclusion

WCAG 2.2 AA as the floor, aiming past it for:
- screen-reader users (NVDA, Windows Narrator, VoiceOver): focus moves to the page heading after navigation, and results, adds, conflicts, and seat changes are announced;
- keyboard-only users: no single-key shortcuts;
- low-vision users: reflow at 320px and 400% zoom, Atkinson Hyperlegible body text, Windows high-contrast support, and color never the only cue.

Reduced motion is respected.
