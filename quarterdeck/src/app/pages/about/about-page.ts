import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'qd-about-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <div class="qd-wrap">
      <header class="qd-page-head">
        <h1 tabindex="-1">About Quarterdeck</h1>
        <p class="qd-lede">
          Quarterdeck helps you build a UCI class schedule that fits. It checks every section
          against your plan before you add it, final exams included, and sends the finished plan
          to your calendar.
        </p>
      </header>

      <div class="qd-ticket about">
        <section aria-labelledby="how">
          <h2 id="how">How it works</h2>
          <ol class="steps">
            <li>
              <a routerLink="/">Find classes</a> for a term by department, GE category,
              instructor, or course title.
            </li>
            <li>
              Every section is stamped <strong>Fits</strong> or <strong>Conflicts</strong>
              against the plan you have open, so you know before you add it.
            </li>
            <li>
              Keep a Plan A and a Plan B in <a routerLink="/plan">My quarter</a>, refresh seat
              counts when you want, and export to Google, Apple, or Outlook calendar.
            </li>
          </ol>
        </section>
        <div class="qd-perf" aria-hidden="true"></div>
        <section aria-labelledby="a11y">
          <h2 id="a11y">Using Quarterdeck with a keyboard or screen reader</h2>
          <ul class="facts">
            <li>Every page has one main heading, labeled landmarks, and a "Skip to main content" link.</li>
            <li>
              When you go to a new page, focus moves to its heading, so a screen reader reads where
              you are and Tab continues from the top of the new page.
            </li>
            <li>
              Search results, adding or removing a section, conflicts, and seat changes are
              announced as they happen.
            </li>
            <li>
              The week in My quarter is built as one list per day, in time order, so a screen reader
              reads it day by day with each class's time, room, and any overlap. Pick List (or use a
              narrow screen) to see it that way too.
            </li>
            <li>Every grade chart has a one-sentence summary and a real table.</li>
            <li>
              Registrar shorthand is spelled out: "Waitlisted", not "Waitl"; "Mon, Wed, Fri", not
              "MWF".
            </li>
            <li>
              There are no single-key shortcuts, so voice control and screen reader commands can't
              trigger anything by accident.
            </li>
            <li>
              Text reflows into one column at 400% zoom, nothing depends on color alone, motion is
              reduced if you ask your system to, and Windows high contrast mode is supported.
            </li>
            <li>
              Body text is set in Atkinson Hyperlegible Next, a typeface the Braille Institute
              designed to stay readable for people with low vision.
            </li>
          </ul>
        </section>
        <div class="qd-perf" aria-hidden="true"></div>
        <section aria-labelledby="data">
          <h2 id="data">Where the data comes from</h2>
          <p>
            Sections, seats, the course catalog, grade history, and term dates come from the
            <a href="https://docs.icssc.club/docs/developer/anteaterapi" rel="noopener">Anteater API</a>, a free
            API run by ICS Student Council. Seat counts are a snapshot from when you searched or
            refreshed, so check WebReg before you enroll. Holidays in the calendar file come from
            the <a href="https://reg.uci.edu/calendars/quarterly/2026-2027/quarterly26-27.html" rel="noopener">UCI Registrar's 2026-27 calendar</a>.
          </p>
        </section>
        <div class="qd-perf" aria-hidden="true"></div>
        <section aria-labelledby="privacy">
          <h2 id="privacy">Your plans stay with you</h2>
          <p>
            Plans are saved in this browser (IndexedDB) and never sent anywhere. Searches go to
            the Anteater API. Clearing your browser's site data deletes your plans, so download a
            copy from My quarter if you want a backup.
          </p>
        </section>
        <div class="qd-perf" aria-hidden="true"></div>
        <section aria-labelledby="credits">
          <h2 id="credits">Credits</h2>
          <p>
            Built by Sasha O'Connor for IN4MTX 133 at UC Irvine, Fall 2026. Not affiliated with UC
            Irvine. Type: Bricolage Grotesque, Atkinson Hyperlegible Next, and IBM Plex Mono.
          </p>
        </section>
      </div>
    </div>
  `,
  styles: `
    .about {
      display: grid;
      max-width: 52rem;
      .qd-perf {
        margin-block: var(--qd-space-5);
      }
    }
    h2 {
      margin-bottom: var(--qd-space-3);
    }
    .steps,
    .facts {
      display: grid;
      gap: var(--qd-space-2);
      margin: 0;
      padding-left: 1.4rem;
      max-width: var(--qd-measure);
    }
    .steps li::marker {
      font-family: var(--qd-font-mono);
      font-weight: 600;
    }
  `,
})
export class AboutPage {}
