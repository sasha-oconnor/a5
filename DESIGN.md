---
name: Quarterdeck
description: A UCI quarter planner set as registrar paperwork, where every section is a ticket already stamped against your plan.
colors:
  blue: "#255799"
  blue-deep: "#1a3f73"
  gold: "#fecc07"
  copy-0: "#fff0a3"
  copy-1: "#ffd5de"
  copy-2: "#ccefd6"
  copy-3: "#d3e3fb"
  copy-4: "#fbd9ad"
  copy-5: "#e4daf8"
  copy-6: "#c9eef0"
  copy-7: "#e6e7ea"
  ok: "#16663a"
  warn: "#8a4a00"
  bad: "#a32019"
  ink: "#16181d"
  ink-soft: "#3a4456"
  paper: "#ffffff"
  paper-tint: "#f6f8fb"
  ground: "#e8edf4"
  ground-deep: "#d5deea"
typography:
  headline:
    fontFamily: "'Bricolage Grotesque Variable', 'Segoe UI Variable Display', 'Segoe UI', system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 780
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  title:
    fontFamily: "'Bricolage Grotesque Variable', 'Segoe UI Variable Display', 'Segoe UI', system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 720
    lineHeight: 1.12
    letterSpacing: "-0.015em"
  title-small:
    fontFamily: "'Bricolage Grotesque Variable', 'Segoe UI Variable Display', 'Segoe UI', system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.12
    letterSpacing: "-0.015em"
  lede:
    fontFamily: "'Atkinson Hyperlegible Next Variable', 'Atkinson Hyperlegible', system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "1.25rem"
    fontWeight: 400
    lineHeight: 1.45
  body:
    fontFamily: "'Atkinson Hyperlegible Next Variable', 'Atkinson Hyperlegible', system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.55
  body-small:
    fontFamily: "'Atkinson Hyperlegible Next Variable', 'Atkinson Hyperlegible', system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "'Bricolage Grotesque Variable', 'Segoe UI Variable Display', 'Segoe UI', system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 680
    letterSpacing: "0.005em"
  button:
    fontFamily: "'Bricolage Grotesque Variable', 'Segoe UI Variable Display', 'Segoe UI', system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 650
    lineHeight: 1.15
  stamp:
    fontFamily: "'Bricolage Grotesque Variable', 'Segoe UI Variable Display', 'Segoe UI', system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 720
    lineHeight: 1.2
    letterSpacing: "0.05em"
  data:
    fontFamily: "'IBM Plex Mono', ui-monospace, 'Cascadia Mono', 'SFMono-Regular', Menlo, monospace"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "'tnum'"
  data-strong:
    fontFamily: "'IBM Plex Mono', ui-monospace, 'Cascadia Mono', 'SFMono-Regular', Menlo, monospace"
    fontSize: "0.9375rem"
    fontWeight: 600
    fontFeature: "'tnum'"
rounded:
  radius: "6px"
  radius-sm: "4px"
  stamp: "3px"
spacing:
  "1": "0.25rem"
  "2": "0.5rem"
  "3": "0.75rem"
  "4": "1rem"
  "5": "1.5rem"
  "6": "2rem"
  "7": "3rem"
  "8": "4rem"
components:
  ticket:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.radius}"
    padding: "1rem"
  button:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.radius-sm}"
    padding: "0.4rem 1rem"
    height: "2.5rem"
  button-hover:
    backgroundColor: "{colors.paper-tint}"
  button-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.radius-sm}"
    padding: "0.4rem 1rem"
    height: "2.5rem"
  button-primary-hover:
    backgroundColor: "#ffd83d"
  button-small:
    padding: "0.3rem 0.7rem"
    height: "2.25rem"
  button-quiet:
    textColor: "{colors.blue}"
    padding: "0.25rem 0.1rem"
    height: "2rem"
  button-quiet-hover:
    textColor: "{colors.blue-deep}"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.radius-sm}"
    padding: "0.5rem 0.75rem"
    height: "2.75rem"
  input-hover:
    backgroundColor: "{colors.paper-tint}"
  chip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.radius-sm}"
    padding: "0.3rem 0.75rem"
    height: "2.25rem"
  stamp:
    backgroundColor: "color-mix(in srgb, #255799 7%, #ffffff)"
    textColor: "{colors.blue}"
    typography: "{typography.stamp}"
    rounded: "{rounded.stamp}"
    padding: "0.18em 0.5em 0.14em"
  stamp-ok:
    backgroundColor: "color-mix(in srgb, #16663a 7%, #ffffff)"
    textColor: "{colors.ok}"
  stamp-warn:
    backgroundColor: "color-mix(in srgb, #8a4a00 7%, #ffffff)"
    textColor: "{colors.warn}"
  stamp-bad:
    backgroundColor: "color-mix(in srgb, #a32019 7%, #ffffff)"
    textColor: "{colors.bad}"
  header-band:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.paper}"
  nav-tab:
    textColor: "{colors.paper}"
    typography: "{typography.button}"
    rounded: "{rounded.radius-sm}"
    padding: "0.35rem 0.9rem"
    height: "2.75rem"
  nav-tab-active:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.ink}"
  week-slip:
    textColor: "{colors.ink}"
    rounded: "{rounded.radius-sm}"
    padding: "0.5rem 0.75rem"
---

# Design System: Quarterdeck

## Overview

**Creative North Star: "The Pre-Stamped Ticket"**

Quarterdeck is registrar paperwork laid on a cool desk blotter. Every grouped surface is a ticket: white stock, a 2px ink rule, small rounded corners, and a colored carbon copy peeking out 5px below and to the right. A course's sections sit under a notched perforation and read like rows of a printed timetable. Each row arrives already stamped against the open plan, so Fits and Conflicts show up in search results, before anything is added.

The density is a working form's. Rows are compact, controls carry bold Bricolage labels, body text is Atkinson at a reading size, and every code, time, room, and seat count is in Plex Mono so columns line up. UC Irvine blue is the registrar's stamp ink and the header band. UC Irvine gold is only ever a fill under ink text. Status is always a rubber stamp in green, amber, or red ink, with a word and an icon. Depth comes from hard offset copies, never from blur.

The system refuses the pastel calendar-plus-sidebar planner. The week is a list per day, not a drag-and-drop board, and every boundary, state, and conflict survives Windows high contrast and print.

**Key Characteristics:**
- White ticket stock with 2px ink rules on a cool blue-gray blotter.
- A colored carbon copy offset under each ticket; each course in a plan owns one copy color.
- Notched perforations between a ticket's head and its body.
- Rubber stamps for every status: an uppercase word, an icon, a 2px border in stamp ink, a slight tilt.
- A red diagonal hatch on anything that conflicts, always paired with a sentence that names the clash.
- Three faces with fixed jobs: Bricolage for headings and controls, Atkinson for reading, Plex Mono for data.
- Hard offset shadows that press flat on click; no blur anywhere.

## Colors

Cool paper and ink carry almost everything; UC Irvine blue and gold mark the brand and the main action, eight pale carbon colors identify courses, and three stamp inks carry status.

### Primary
- **UCI Stamp Blue** (#255799): The registrar's ink. The header band, links and quiet buttons, course codes, the focus ring on paper, the carbon under primary buttons, grade-distribution bars, and informational stamps such as "In Plan A". At 7.2:1 on white it works as text.
- **Deep Stamp Blue** (#1a3f73): Hover for links and quiet buttons.

### Secondary
- **UCI Canary Gold** (#fecc07): A fill, always under ink text (12:1): the primary button, the current nav tab, the skip link, and text selection. On a blue or ink surface it is also the focus ring.

### Tertiary
Carbon copies, light enough for ink text on top (over 12:1). They are assigned to courses in this order.
- **Canary Copy** (#fff0a3): The first course's color, and the default carbon under any ticket that is not a planned course.
- **Pink Copy** (#ffd5de), **Green Copy** (#ccefd6), **Blue Copy** (#d3e3fb), **Goldenrod Copy** (#fbd9ad), **Lavender Copy** (#e4daf8), **Aqua Copy** (#c9eef0), **File Gray Copy** (#e6e7ea): Courses two through eight.

### Neutral
- **Registrar Ink** (#16181d): All text, every 2px rule, the edge around every carbon, and the fill of a checked segmented option or plan card.
- **Soft Ink** (#3a4456): Secondary text, timetable column labels, hour labels, and the seat-meter fill. 8:1 on the blotter, 10:1 on paper.
- **Ticket Stock** (#ffffff): Tickets, inputs, buttons, and the ground under stamps; text on the blue band.
- **Cool Paper** (#f6f8fb): Hover on buttons, inputs, and chips; the footer band; prerequisite groups.
- **Desk Blotter** (#e8edf4): The page behind every ticket. It also fills the perforation notches, so they read as punched through.
- **Deep Blotter** (#d5deea): Hairlines between timetable rows and on the week grid, the carbon under default buttons and plan cards, and skeleton ticket edges.

### Stamp Inks
Each is 6.5:1 or better on white and on its own 7% wash.
- **Stamp Green** (#16663a): Open and Fits; the confirmation line after an export.
- **Stamp Amber** (#8a4a00): Waitlist, seat meters with 10% or fewer seats left, prerequisite notes, and the rule around a plan warning.
- **Stamp Red** (#a32019): Full, Cancelled, and Conflicts; the conflict hatch; errors, invalid fields, and clash notes.

### Named Rules
**The Gold Is a Fill Rule.** UC Irvine gold never colors text. It fills a surface that carries ink text, or rings focus on a blue or ink surface. Nowhere else.

**The Course Copy Rule.** Each course in a plan owns one copy color, given in palette order to the first free slot and kept while the course stays in the plan. That color follows the course everywhere it appears: the carbon under its card, its slips in the week, and its tag in the finals list. Canary is also every other ticket's default carbon, so on a course card the "In Plan A" stamp, not the canary alone, says the course is planned.

**The Stamp Ink Rule.** Status is said in stamp ink with a word and an icon: green for open and fits, amber for waitlist and low seats, red for full, cancelled, and conflicts. Color is the second cue, never the only one.

## Typography

**Display Font:** Bricolage Grotesque Variable (with Segoe UI Variable Display, Segoe UI, system-ui)
**Body Font:** Atkinson Hyperlegible Next Variable (with Atkinson Hyperlegible, system-ui)
**Label/Mono Font:** IBM Plex Mono, loaded at 400 and 600 (with ui-monospace, Cascadia Mono, Menlo)

**Character:** Bricolage is the printed form: heavy, tightly tracked headings and the labels on every control. Atkinson is the reading voice, chosen for low-vision legibility. Plex Mono is the registrar's typewriter, kept for data so that times and codes line up.

### Hierarchy
- **Headline** (780, 30px, rising to 40px from 896px wide, line-height 1.12, -0.025em): The page h1, one per page. It takes focus after navigation without showing a ring.
- **Title** (720, 24px, 1.12, -0.015em): Section h2s. Course titles on course cards use this size at 700.
- **Title Small** (700, 20px, 1.12, -0.015em): h3s. The h2s of side tickets take this size at 720.
- **Lede** (Atkinson 400, 20px, 1.45, Soft Ink, 52ch max): The one line under each page h1.
- **Body** (Atkinson 400, 17px, 1.55): Reading text. Paragraphs stop at 60ch, about 75 characters of Atkinson.
- **Body Small** (Atkinson 400, 15px): Meta lines, hints, notes, instructors in timetable rows, and the footer. 14px is the floor for any reading text.
- **Label** (Bricolage 680, 15px, +0.005em): Form labels and legends. Buttons and nav tabs use Bricolage 650 at 15px; small buttons, chips, and segmented options drop to 14px.
- **Stamp** (Bricolage 720, 14px, +0.05em, uppercase): Rubber-stamp statuses only.
- **Data** (Plex Mono 400, 15px, 1.45, tabular figures; 600 for codes): Course and section codes, days and times, final exam dates and times, rooms, seat counts, and grade percentages. Course codes in cards take 600 in UCI Stamp Blue. In week slips and finals tags the course name is instead a Bricolage 750 label on its copy color.

### Named Rules
**The Mono Is Data Rule.** Plex Mono sets what a registrar prints in a column: codes, class and exam days and times, rooms, and counts, always with tabular figures. Sentences are never mono, including fallbacks that stand in a data column, such as "Time to be announced" and "No seat limit listed".

**The Fixed Scale Rule.** Type sits on a fixed rem scale (14, 15, 17, 20, 24, 30, 40px). Breakpoints change structure, not text size; the only step is the h1 at 896px.

## Layout

Content sits in one centered column, at most 76rem (1216px) wide, with 16px side padding that grows to 32px from 640px. Page heads get room above and little below (32px over, 24px under; 48px over from 896px). Tickets stack 32px apart. Inside a ticket the padding is 16px, 24px from 640px. Spacing steps on a 4px base: 4, 8, 12, 16, 24, 32, 48, 64. Lists of tickets reserve the carbon's offset as padding so a carbon is never clipped.

Viewport breakpoints change structure only. At 640px forms go to two columns. At 896px the refine panel opens as a side-by-side grid and the h1 steps up. At 1200px the plan page gains a 22rem side column and the course page a 24rem left column. Below 640px the header nav becomes three equal tabs that may wrap but never scroll.

Components reflow by their own width through container queries, so one card works in a sidebar or across a page:
- **Course card:** rows stack on narrow cards; from 34rem each section takes two lines; from 54rem it is a real timetable whose column labels (Section, Instructor, Days, time, place, Seats, Status, Your plan) and rows share one subgrid.
- **Week:** a list per day; from 30rem each slip gets a 9.5rem time column; from 40rem it can be a Grid, which sets the same lists as day columns on a time scale (5rem per hour, a 3.5rem hour gutter). The week opens as Grid only while side-by-side clashes leave every slip at least 6rem wide, measured in rem so larger text tips it to the list sooner; otherwise it opens as the list. The student's own Grid or List pick wins and is kept while the app stays open.
- **Export:** two columns from 44rem.

Everything reflows at 320px and at 400% zoom. Every ticketed control (buttons, chips, inputs, selects, segmented options, nav tabs) is 44px tall on touch; quiet text buttons keep at least 32px. Print gives ink on white with no chrome: carbons drop, buttons hide, the blue band turns to ink text, and week slips keep their copy colors.

**The Grid Is Still a List Rule.** In the week's Grid view each day stays an ordered list. Slips are placed by start time, and side-by-side clashes split the day into lanes. A slip's lines run course, then time, then section and room, and a slip too short for its text drops whole lines from the end, never half a line. A narrow slip (8rem or less) drops am/pm and the section type; a thin one (4.5rem or less) shows the course number alone. Lines drop only visually, so a screen reader still hears every part. Nothing is dragged.

## Elevation & Depth

The system is flat paper with hard offset copies, and there is no blur anywhere. A ticket's depth is its carbon: a copy-colored sheet with its own 2px ink edge, offset 5px down and right. Controls carry a 3px version and press flat onto it when clicked. Messages and states (warnings, notes, empty results, errors, skeletons) lie flat with no carbon. In Windows high contrast every carbon drops and the 2px borders turn CanvasText.

### Shadow Vocabulary
- **Ticket carbon** (`box-shadow: 5px 5px 0 0 var(--qd-copy, var(--qd-copy-0)), 5px 5px 0 2px var(--qd-ink)`): Under every content ticket: course cards, the search form, plan and course-page panels.
- **Button carbon** (`box-shadow: 3px 3px 0 0 var(--qd-btn-copy), 3px 3px 0 2px var(--qd-ink)`): Under buttons and plan cards. The copy is Deep Blotter on default buttons and UCI Stamp Blue on primary buttons.
- **Ink offset** (`box-shadow: 3px 3px 0 0 var(--qd-ink)`): A solid ink shadow under the current nav tab, the header's term select, and the quick-start links.
- **Pressed** (`transform: translate(3px, 3px); box-shadow: none`): On click, and on a checked plan card. 120ms with `cubic-bezier(0.22, 1, 0.36, 1)`.

### Named Rules
**The Hard Copy Rule.** Depth is a hard offset with zero blur: a copy color with a 2px ink edge, or solid ink. A soft or blurred shadow does not exist in this world.

**The Press Rule.** Anything with a carbon that can be clicked moves onto its carbon when pressed: 3px down and right, carbon gone. A disabled control loses its carbon and takes a dashed border instead.

## Shapes

Corners are small and gently rounded: 6px on tickets; 4px on controls and on boxes inside a ticket (buttons, inputs, selects, chips, segmented controls, nav tabs, notes, week slips); 3px on stamps, finals tags, and the tops of grade bars; 2px on seat-meter bars and skeleton lines.

Edges are 2px ink: ticket and control borders, the rule under a results head, a timetable head, or a day name, and the left rule of a nested prerequisite list. Lighter lines are 1px and only separate things: Deep Blotter hairlines between timetable rows and on week-grid hours, and dashed Soft Ink lines between clashes and between finals. Other dashed lines are the perforation, the 2px tear lines above the footer and the to-be-announced list, a disabled control's border, the delete confirmation's red box, and the box around a prerequisite group.

The perforation is a 2px dashed line (7px of ink, 5px of gap) that runs to the ticket's edges, with a 16px half-circle notch at each end, filled with Desk Blotter and edged in 2px ink. Stamps tilt -1.5 degrees; a plain stamp sits level, for a neutral fact like "In Plan A" in a card's meta line.

Icons are one drawn family on a 24px grid with a 2px stroke, the same weight as the rules, with square caps and mitred joins so they read as printed marks. They are always decorative; the text beside them carries the meaning.

**The 2px Rule.** Every edge that matters is 2px: tickets, controls, stamps, slips, meter bars, and icon strokes. Anything lighter is a 1px separator.

## Components

### Buttons
A small ticket on its own carbon that presses down when clicked.
- **Shape:** 4px corners, 2px ink border, 40px tall (44px on touch), Bricolage 650 at 15px, an optional 1.15em icon before the label.
- **Default:** Ticket Stock fill, ink text, Deep Blotter carbon. Hover: Cool Paper.
- **Primary:** UCI Canary Gold fill, ink text, UCI Stamp Blue carbon. Hover: a lighter gold (#ffd83d). Used for Search, for Add in every timetable row, for Save name, for the calendar download, and for Find classes on the empty plan and not-found pages.
- **Small:** 36px tall, 14px text. The Add and Remove buttons in rows and the plan actions.
- **Quiet:** Underlined UCI Stamp Blue text in the body face at 650, with no ticket, for Rename, Duplicate, Delete, and inline retries. Hover: Deep Stamp Blue with a 2px underline.
- **Destructive:** A default button with Stamp Red text, used for the final delete confirmation.
- **Pressed / Disabled:** See the Press Rule.

### Stamps
- **Style:** Uppercase Bricolage 720 at 14px with +0.05em tracking and a 1em icon; a 2px border and text in the stamp's ink, on a 7% wash of that ink; 3px corners; tilted -1.5 degrees.
- **Enrollment status:** Open (green, check), Waitlist (amber, clock), Full (red, cross), Cancelled (red, cross), New only (blue, info).
- **Fit against the plan:** Fits (green, check), Conflicts (red, alert), In Plan A (blue, ticket). On the plan page only a clash earns a fit stamp.
- WebSoc shorthand is spelled out on every stamp.

### Chips
- **Style:** 36px tall (44px on touch), 2px ink border, 4px corners, Ticket Stock, Bricolage 620 at 14px. Hover: Cool Paper.
- **State:** Toggle buttons with `aria-pressed`. A pressed chip shows a check mark before its label, and the mark carries the state. Used for weekday refiners and for picking an instructor on the grades panel.

### Cards / Containers
- **Corner Style:** 6px.
- **Background:** Ticket Stock on the Desk Blotter.
- **Shadow Strategy:** The ticket carbon (see Elevation & Depth). Notes, warnings, empty results, errors, and skeletons are flat.
- **Border:** 2px ink. The rule's color states a message ticket's kind: amber for a warning, red for an error or the conflicts panel, blue for an information note.
- **Internal Padding:** 16px, 24px from 640px wide.

### Inputs / Fields
- **Style:** 44px tall, 2px ink border, 4px corners, Ticket Stock, 17px body text. Selects carry a drawn ink chevron. The placeholder is a slate (#5c6678, 5.8:1). Department codes and course numbers are typed in mono.
- **Labels and hints:** A Bricolage 680 label above the field; a 14px Soft Ink hint below.
- **Hover:** Cool Paper.
- **Focus:** The global ring: 3px UCI Stamp Blue, offset 2px.
- **Error / Disabled:** An invalid field takes a red border thickened by a 1px inset, with a red message and an alert icon below. A disabled field takes a dashed border and Soft Ink text.
- **Segmented control:** Native radio buttons in one 2px ink box with 2px dividers. The checked option fills with ink and takes paper text. Focus draws the 3px ring inside the option: UCI Stamp Blue, or gold on the checked one.

### Navigation
- **Header band:** UCI Stamp Blue with a 2px ink rule below. It holds the wordmark (a gold ticket over a paper copy, split by a dashed perforation, then "Quarterdeck" in Bricolage 800 at 24px), the term select with a 3px ink offset, and three tabs: Find classes, My quarter, About.
- **Tabs:** Paper-white Bricolage 650 at 15px, 44px tall. Hover adds a 2px underline. The current page is a gold tab with an ink border, ink text, and a 3px ink offset.
- **Focus on blue:** The ring turns gold.
- **Count tag:** The plan's units ride on the My quarter tab, and the result count on Refine results, as a small ink tag: paper Plex Mono 600 on ink with 3px corners. A count is data, not a status, so it is neither a stamp nor a pill.
- **Phones:** Three equal tabs that wrap their labels and never scroll; the unit count takes its own line under My quarter.
- **Footer:** A Cool Paper band under a 2px dashed tear line, in Body Small Soft Ink.

### Ticket and Perforation
The signature container. A course card puts its code (mono 600, blue) above a 24px title that links to the course page, then a meta line of units, section count, and an "In Plan A" stamp when planned. The perforation follows, then the timetable. A planned course's card takes that course's copy color as its carbon.

### Timetable Row
- **Content:** Section type and number (Bricolage 700) over its code (mono); the instructor; days, times, and room in mono; the final exam date and time in mono below; a seat meter; a status stamp; and the plan column, a fit stamp over an Add or Remove button.
- **Rhythm:** 12px vertical padding, separated by 1px Deep Blotter hairlines. On wide cards the column labels (Bricolage 700 at 14px, Soft Ink) sit over a 2px ink rule.
- **Conflict:** The row takes the hatch, bleeding 8px past its sides with 4px corners. Below it, a note in a Ticket Stock box with a 2px red rule says the clash in a sentence that starts "Clashes with" and names each section it hits.
- **Cancelled:** The name and times are struck through with a 2px line in Soft Ink.
- **Seat meter:** "12 of 150 left" in mono beside a small bar with a 2px ink edge. The bar fills Soft Ink, amber at 10% or fewer seats left, red when none are left. The text, not the bar, carries the count.

### Conflict Hatch
- **Style:** Red stripes at -45 degrees, 3px of Stamp Red at 22% then 6px clear, layered on any conflicting row, week slip, or final.
- **Pairing:** Always with words: a stamp, a clash sentence, or an alert icon beside ink text.
- **Forced colors:** The stripes drop and the element takes a dashed outline.

**The Ink-On-Hatch Rule.** Text that sits on the hatch is ink. Red goes to the icon, or the red sentence gets its own paper box or stamp wash. Red text over the hatch and a course color falls below 4.5:1.

### Week Slip
- **Style:** One slip per meeting: 2px ink border, 4px corners, filled with its course's copy color (kept in print). Time in mono 600, the course in Bricolage 750, then section and room (room in mono 14px).
- **Clash:** A red border and the hatch, plus an ink sentence that starts "Overlaps" with a red alert icon. In Grid view the sentence moves to screen readers only and a red alert mark leads the course name.
- **In Grid view:** Section and room share one line, which ends in an ellipsis instead of wrapping when it runs long.

### Finals List
- **Style:** One line per course, soonest first, split by 1px dashed Soft Ink lines. The exam date (600) and time sit in Plex Mono, then the course as a tag on its copy color (2px ink border, 3px corners, Bricolage 750 at 15px) and its room in mono at 14px. A final without a time says so in Atkinson.
- **Clash:** The line takes the hatch, and an ink note at 14px, "Same time as the … final", is led by a red alert icon.

### Loading States
- **Style:** While a page waits on the API it shows flat skeleton tickets with Deep Blotter edges and ruled lines that shimmer (1.4s, linear), not a spinner. Errors come back as a flat ticket with a red rule, a plain sentence, and a Try again button.

## Do's and Don'ts

### Do:
- **Do** put every grouped surface on a ticket: Ticket Stock, a 2px ink rule, 6px corners, and a 5px carbon. Let warnings, notes, errors, and empty results lie flat.
- **Do** separate a ticket's head from its body with the notched perforation.
- **Do** stamp every status with a word and an icon in stamp ink, tilted -1.5 degrees.
- **Do** mark every conflict twice: the red hatch, plus a sentence that names what it clashes with.
- **Do** give each planned course one copy color and use it on its card's carbon, its week slips, and its finals tag.
- **Do** set codes, class and exam days and times, rooms, and seat counts in Plex Mono with tabular figures.
- **Do** use the 3px focus ring: UCI Stamp Blue on paper, offset 2px; gold on blue or ink; Highlight in forced colors.
- **Do** keep motion to state changes: 120ms with cubic-bezier(0.22, 1, 0.36, 1), and none when reduced motion is on.
- **Do** lay out the week as one list per day, and in Grid view drop whole lines that do not fit, visually only.
- **Do** make every ticketed control 44px tall on touch.

### Don't:
- **Don't** use a blurred or soft shadow; depth is a hard offset copy or nothing.
- **Don't** use pill badges; a status is a stamp.
- **Don't** set red text directly on the hatch; use ink text with a red icon, or put the red sentence in its own paper box.
- **Don't** set UC Irvine gold as text; it is a fill under ink text, or a focus ring on blue or ink.
- **Don't** set sentences in mono.
- **Don't** make the week a drag-and-drop calendar grid; the Grid view is the same lists placed by time.
- **Don't** let color carry meaning alone: every stamp has a word, every conflict a hatch and a sentence, every seat meter its count in text.
- **Don't** use UC Irvine logos or its wordmark; Quarterdeck uses UCI's colors as an unaffiliated student project.
