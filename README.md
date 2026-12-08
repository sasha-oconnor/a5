# A5
## Authors
Names: Aleksander (Sasha) O'Connor

Emails: aleksano@uci.edu

Group: A5 97

## Project Basics
1. What framework(s) did you use?

I built this website for schedule planning using Angular 21. Besides Angular itself, it uses three packages:
- Angular CDK, for its LiveAnnouncer, which sends short status messages to screen readers.
- idb, a small wrapper around IndexedDB, the browser database where plans are saved.
- Fontsource, which bundles the three fonts into the project, so they do not have to load from Google Fonts.

All of the class schedule data comes from the Anteater API (https://anteaterapi.com). The unit tests were made using Vitest.

2. How can we run your app? Let us know any packages that need to be installed, what folder to start in, and either what file to open or what command(s) to run.

Start in the `quarterdeck` folder. The project needs Node.js 20.19+, 22.12+, or 24+, which are the versions Angular 21 supports. It also needs an internet connection, because the class data comes from the Anteater API. No API key is needed.

```
cd quarterdeck
npm ci
npm start
```

Then open http://localhost:4200 in Chrome. `npm ci` installs the exact package versions saved in package-lock.json. To run the unit tests once, run `npm test -- --watch=false`.

3. How long, in hours, did it take you to complete this assignment?

This assignment took me about 20-25 hours total.

4. What online resources did you consult when completing this assignment? List specific URLs, and cite example queries given to any AI tools.

Generative AI: I used Claude Code (Anthropic) in VS Code to help plan many of the modals. It helped me improve my UI design as well as write the About page and struture the quarter planner. I made all the API calls to Anteater API myself, and revised code as it was written.

Pages used while building:
- https://anteaterapi.com/reference and https://github.com/icssc/anteater-api (Anteater API endpoints and source code)
- https://docs.icssc.club/docs/developer/anteaterapi/attribution-policy (Anteater API attribution rules)
- https://reg.uci.edu/calendars/quarterly/2026-2027/quarterly26-27.html (UCI holidays for the calendar export)
- https://brand.uci.edu/identity/colors.php (UCI blue and gold)
- https://angular.dev, https://material.angular.dev/cdk/a11y/overview, and https://github.com/jakearchibald/idb (Angular, the Angular CDK, and idb)
- https://fontsource.org (fonts)
- https://www.rfc-editor.org/rfc/rfc5545 (the .ics calendar file format)
- https://www.w3.org/WAI/WCAG22/quickref/, https://playwright.dev, and https://github.com/dequelabs/axe-core (accessibility guidelines and testing)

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

I am claiming both bonus points, for the responsive design and accessibility in Question 12 and for building a real Winter 2027 planner with live class data, conflict checks, and calendar export.

### Part 1: Styling
7. In a couple of sentences, describe what **styling** you applied to your app to differentiate it from your framework's default components. Make sure to point out your colors, font, and other CSS property.

Quarterdeck has the same vibe as the registrar, with white "ticket" cards in UCI blue and gold and the fonts Bricolage Grotesque, Atkinson Hyperlegible Next, and IBM Plex Mono. The other CSS property is box-shadow, which puts a hard "carbon copy" under every card and button.

### Part 2: Basic features
In a couple of sentences each, describe your app's ...

8. re-usable components.

The main re-used component is the section row, which shows one class section with its times, instructor, seats, status, and an Add or Remove button. The same row appears on the search results, the course page, and My quarter, and its `context` input changes the badge for each page. Other shared components include the header, footer, term picker, and grade chart.

9. pages.

Quarterdeck has four pages, which are Find classes for searching this term's classes, the course page with the description, prerequisites, grades, and sections, My quarter for the saved plan, and About. Any other address shows a not-found page, and the search is kept in the URL, so Back and refresh bring back the same results.

10. interactive feature(s).

Students can search and filter this term's classes, and adding a section checks it right away for class time and final exam conflicts. On the course page, an instructor picker switches the grade chart, and on My quarter, students can manage several plans, refresh seat counts, and export the plan to a calendar.

### Part 3: Advanced feature
11. What advanced feature did your app implement? In **about a paragraph**, describe the feature, making sure to justify how it meaningfully impacts the user experience.

For the advanced feature, Quarterdeck calls the Anteater API with parameters and also saves plans as JSON. It calls nine Anteater API endpoints, including two grade endpoints for the course page. Plans are saved in IndexedDB as JSON, so they are still there after a refresh, and they can be downloaded and imported as .json files or exported as a calendar file. This matters because students plan with the real Winter 2027 schedule and seat counts instead of copying them by hand from WebSoc, and the finished plan ends up in the calendar they already check every day.

### Part 4: Design & accessibility
12. In about a paragraph, describe the design or accessibility principle that your app demonstrates, making sure to justify both **WHY that principle mattered** to prioritize for your app specifically, and HOW that principle is demonstrated in your app's functionality.

Quarterdeck follows two principles, responsive design and accessibility. Responsive design mattered because students build a schedule on a laptop during enrollment and then check it on a phone between classes. The layout uses CSS grid and container queries, and the week on My quarter changes from a time grid to a day-by-day list when there is not enough room. Accessibility mattered because every UCI student has to plan a quarter, including students who use a screen reader or only a keyboard. Quarterdeck shows the week as one list per day, reads changes like "Added COMPSCI 161 Lecture A to Plan A" out loud, and never uses color alone to show a conflict.
