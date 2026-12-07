# A5
## Authors
Names: Aleksander (Sasha) O'Connor

Emails: aleksano@uci.edu

Note: the README template uses the word "app" to mean the "website" OR "mobile app" you build for this project.

## Project Basics
1. What framework(s) did you use?

Quarterdeck is a website for planning a quarter of classes at UCI, built with Angular 21 (version 21.2). It is a website, not an Ionic app. The code is TypeScript, and the styles are SCSS. Besides Angular itself, it uses three packages:
- Angular CDK, for its LiveAnnouncer, which sends short status messages to screen readers.
- idb, a small wrapper around IndexedDB, the browser database where plans are saved.
- Fontsource, which bundles the three fonts into the project, so they do not have to load from Google Fonts.

All of the class data comes live from the Anteater API (https://anteaterapi.com), a free public API made by ICS Student Council at UCI. The unit tests use Vitest, which is the default test runner for new Angular 21 projects.

2. How can we run your app? Let us know any packages that need to be installed, what folder to start in, and either what file to open or what command(s) to run.

Start in the `quarterdeck` folder. The project needs Node.js 20.19+, 22.12+, or 24+, which are the versions Angular 21 supports. It also needs an internet connection, because the class data comes from the Anteater API. No API key is needed.

```
cd quarterdeck
npm ci
npm start
```

Then open http://localhost:4200 in Chrome. `npm ci` installs the exact package versions saved in package-lock.json. To run the unit tests once, run `npm test -- --watch=false`.

Plans are saved in the browser, so they are still there after a refresh. To see the My quarter page filled in without adding sections by hand, open My quarter, press "Import a plan file," and choose `sample-plan-winter-2027.json` from the top folder of the project. The sample plan has a few conflicts in it, so the conflict warnings show up.

3. How long, in hours, did it take you to complete this assignment?

[TODO: hours]

4. What online resources did you consult when completing this assignment? List specific URLs, and cite example queries given to any AI tools.

Generative AI: I used Claude Code (Anthropic) in VS Code for this whole assignment, and it wrote most of the code. These are the queries and choices I gave it:
- My first query was the full text of the A5 assignment page, pasted into Claude Code's plan mode, so it would plan the project before writing any code.
- It asked me three questions, and I picked "UCI quarter planner" over an art collection explorer and a beach-day forecaster, "Angular website" over an Ionic app, and "Solo."
- I read and approved its written plan. The plan listed the pages, the API endpoints, the design, and how each rubric item would be met.
- Before the design work, I kept the name "Quarterdeck," chose to lead with finding sections that fit and catching conflicts (instead of leading with instructor grades), and chose plain, direct wording for the on-screen text.
- Claude Code then built the site in steps, with a git commit after each step, and wrote the unit tests. It tested its own work in a browser with Playwright and the axe accessibility checker, then fixed what they found.
- Claude Code also drafted the answers in this README. [TODO: say what you reviewed, tested, or changed yourself]

Pages used while building:
- https://anteaterapi.com/reference (the Anteater API reference, for every endpoint and parameter)
- https://github.com/icssc/anteater-api (the Anteater API's source code and README)
- https://docs.icssc.club/docs/developer/anteaterapi/attribution-policy (the Anteater API attribution rules, which is why every page with API data says "Data from Anteater API" with a link)
- https://reg.uci.edu/calendars/quarterly/2026-2027/quarterly26-27.html (the UCI Registrar's 2026-27 calendar, for the holidays that the calendar export skips)
- https://brand.uci.edu/identity/colors.php (UCI's current blue, #255799, and gold, #FECC07)

Documentation for the libraries, standards, and testing tools the project uses:
- https://angular.dev (Angular 21 components, signals, routing, and testing)
- https://material.angular.dev/cdk/a11y/overview (the Angular CDK LiveAnnouncer)
- https://github.com/jakearchibald/idb (idb, the IndexedDB wrapper)
- https://fontsource.org (Bricolage Grotesque, Atkinson Hyperlegible Next, and IBM Plex Mono)
- https://www.rfc-editor.org/rfc/rfc5545 (the iCalendar standard that .ics calendar files follow)
- https://www.w3.org/WAI/WCAG22/quickref/ (WCAG 2.2, the accessibility guidelines the site was checked against)
- https://playwright.dev and https://github.com/dequelabs/axe-core (the browser testing tool and accessibility checker used for testing, which are not part of the project's packages)

5. What classmates or other individuals did you consult as part of this assignment? What did you discuss?

I did not consult any classmates or other individuals.

## Requirements
### Overall
6. How many assignment points do you believe you completed (replace the *'s with your numbers)?

12/10
- 1/1 Styling
- 1/1 Re-used Component
- 1/1 Multiple pages
- 2/2 Interactivity
- 3/3 Advanced feature
- 2/2 Use of design/ accessibility principle (1 base + 1 bonus)
- 2/2 Overall compelling submission (1 base + 1 bonus)

I am claiming both bonus points. Question 12 describes two design principles, responsive design and accessibility. For the compelling submission bonus, Quarterdeck is a tool a UCI student could use for real to plan Winter 2027, because it runs on live class data. Before a student adds a section, it checks for both class time and final exam conflicts. When the plan is done, it exports the whole quarter to Google, Apple, or Outlook calendar, with UCI holidays skipped. It is also built to work with only a keyboard or a screen reader.

### Part 1: Styling
7. In a couple of sentences, describe what **styling** you applied to your app to differentiate it from your framework's default components. Make sure to point out your colors, font, and other CSS property.

Quarterdeck is styled like registrar paperwork, meaning every card is a white "ticket" with a 2px black border and a colored "carbon copy" peeking out from under its bottom-right corner. Section statuses are rubber stamps in green, amber, and red ink.
- **Fonts:** Bricolage Grotesque for headings, buttons, and the nav bar; Atkinson Hyperlegible Next for body text; and IBM Plex Mono for course codes, times, rooms, and seat counts. Atkinson Hyperlegible was designed by the Braille Institute to be easier to read for people with low vision.
- **Colors:** UCI's brand blue (#255799) for the header and links, and UCI gold (#FECC07) as a fill behind black text, on a pale blue-gray background (#E8EDF4). Each course in a plan gets its own light carbon-copy color, like canary, pink, or green, so the same course has the same color everywhere in the plan.
- **Other CSS property:** box-shadow. The carbon copy under each ticket is a hard box-shadow with no blur, and every button sits on its own smaller copy. When a button is clicked, a transform moves it down onto its copy, so it looks like it is being pressed. Dashed "perforation" lines divide parts of a ticket, and anything with a conflict gets a striped pattern made with repeating-linear-gradient.

### Part 2: Basic features
In a couple of sentences each, describe your app's ...

8. re-usable components.

The main re-used component is the section row (`src/app/shared/section-row.ts`). One row shows one section, including its type, days and times, instructor, room, a seat meter, its status, and an Add or Remove button with a badge that says whether it fits the open plan. The same row appears on all three main pages, which are the search results, the course page, and My quarter, and its `context` input changes the badge for each page. Rows are grouped by a timetable component, and on the search results and My quarter page, each timetable sits inside a course card component.

Other shared components are the site header and footer (on every page), the term picker, the "Data from Anteater API" credit, a loading and error box with a Try again button, the grade chart, the prerequisite tree, and the icon set.

9. pages.

Quarterdeck has four pages plus a not-found page, and each one has its own browser tab title.
- **Find classes** (`/`) searches this term's classes by department, GE category, instructor, or course title, then narrows the results with filters. Before the first search, it shows what each stamp on a section means.
- **The course page** (for example, `/course/COMPSCI/161`) shows the catalog description, prerequisites, grade history by instructor, and this term's sections.
- **My quarter** (`/plan`) is the saved plan, with the week, conflicts, finals, key dates, and exports.
- **About** (`/about`) explains how to use the site with a keyboard or screen reader, where the data comes from, and where plans are saved.
- Any other address shows a not-found page with links back.

The search is kept in the URL, so the Back button, a refresh, or a shared link brings back the same results.

10. interactive feature(s).

- **Search and filters:** the results narrow right away as the filters change (open seats only, fits my plan, days on campus, start and end times, section type, and cancelled sections). The number of results is also read out to screen readers.
- **Add and Remove:** adding a section checks it against the plan for overlapping class times and final exams. The badge on every row updates to Fits, Conflicts, or In Plan A, and the unit count in the header changes.
- **Course page:** an instructor picker switches the grade chart to one instructor and compares it with all instructors. A Chart/Table switch shows the same grades as a table.
- **My quarter:** students can create, rename, duplicate, and delete plans (Plan A, Plan B), and switch the week between a time grid and a day-by-day list. "Refresh seats" gets live seat counts and lists what changed, for example "COMPSCI 161 Lecture B is now Waitlisted (was Open)." The plan can be downloaded as a calendar file or a plan file, imported from a plan file, and printed.

### Part 3: Advanced feature
11. What advanced feature did your app implement? In **about a paragraph**, describe the feature, making sure to justify how it meaningfully impacts the user experience.

Quarterdeck uses both harder versions of the advanced feature, meaning it makes many API calls with parameters and also saves plans as JSON. It calls nine endpoints of the Anteater API, and seven of them take parameters. A search calls `/websoc` with the term's year and quarter plus a department, GE category, or instructor name. Then `/courses/batch` gets the full title of every course in the results, with up to 40 course IDs in each call. The course page calls `/courses/{id}` for the description and prerequisites, two grade endpoints with the department and course number, and `/websoc` with the same department and course number for this term's sections. My quarter calls `/calendar` with the year and quarter to get the first and last days of classes and the finals week. The "Refresh seats" button sends every saved section code in one `/websoc` call, compares the answer with the saved copy, and lists what changed. This matters for students because they plan with the real Winter 2027 schedule and real seat counts, instead of copying them by hand from WebSoc, UCI's official schedule of classes.

Plans are saved in IndexedDB as JSON, so they are still there after a refresh, and My quarter still opens from the saved copy when the internet is down. A plan can also be downloaded as a .json file and imported on another computer, and the import checks the file before saving anything. Finally, the plan can be downloaded as a calendar file (.ics) that is built in the browser from the plan and the `/calendar` dates. Each section becomes a weekly event from the first day of classes to the last, with UCI holidays skipped, and each final exam is its own event. This means the plan ends up in the calendar a student already checks every day, instead of only in a website they have to remember to open.

### Part 4: Design & accessibility
12. In about a paragraph, describe the design or accessibility principle that your app demonstrates, making sure to justify both **WHY that principle mattered** to prioritize for your app specifically, and HOW that principle is demonstrated in your app's functionality.

Quarterdeck follows two principles, responsive design and accessibility.

**Responsive design.** This mattered because students build a schedule on a laptop during enrollment, then check it on a phone between classes to see where the next class is or whether a seat opened up. The layout uses CSS grid and container queries, meaning each part of a page changes based on how much room it has, instead of only on the screen width. The week on My quarter is the clearest example. When its box is at least 640px wide, the week can be a time grid with a column for each day, and when it is narrower, the same lists become a day-by-day agenda. Classes that overlap sit side by side in the grid, so a plan with clashes can make each block too thin to read. When that would happen, the week starts as the list instead, and students can still switch to the grid. That check is based on the text size, meaning a student who sets a larger font in the browser gets the list sooner. On phones, section rows stack into cards, the filters fold into a "Refine results" button, and the nav bar gets more compact. Every page was tested from 320px to 1440px wide, including the widths that match 200% and 400% zoom, and nothing scrolls sideways. On touch screens, buttons are at least 44px tall, so they are easy to tap.

**Accessibility.** This mattered because every UCI student has to plan a quarter, including students who use a screen reader, use only a keyboard, or have low vision. A schedule is usually shown as a colored grid, which does not work for someone who cannot see the screen or use a mouse. Quarterdeck builds the week as one list per day in time order, so a screen reader reads each class with its time, room, and any overlap. After every page change, focus moves to the page's main heading, which Angular does not do by default, so screen reader users hear where they are. Changes are read out loud too, for example "Added COMPSCI 161 Lecture A to Plan A. 4 units planned. No conflicts." Color is never the only signal, because conflicts also get a warning icon, a striped pattern, and a sentence that names the other class. WebSoc's short forms like "Waitl," "Lec," and "MWF" are spelled out as "Waitlisted," "Lecture," and "Mon, Wed, Fri," and the grade chart has a one-sentence summary and a table view. The site also has a skip link, a high-contrast focus outline, and support for reduced motion and Windows high contrast mode. The axe accessibility checker found zero problems on every page at phone, tablet, and laptop widths.
