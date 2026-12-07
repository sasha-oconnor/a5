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

      <div class="about">
        <section class="qd-ticket" aria-labelledby="how">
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

        <section class="qd-ticket" style="--qd-copy: var(--qd-copy-3)" aria-labelledby="a11y">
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
              The week view has an agenda version: a plain list by day that reads in time order.
              Each class in the week grid is also a link with its full description.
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

        <section class="qd-ticket" style="--qd-copy: var(--qd-copy-2)" aria-labelledby="data">
          <h2 id="data">Where the data comes from</h2>
          <p>
            Sections, seats, the course catalog, grade history, and term dates come from the
            <a href="https://icssc.link/about-anteaterapi" rel="noopener">Anteater API</a>, a free
            API run by ICS Student Council. Seat counts are a snapshot from when you searched or
            refreshed, so check WebReg before you enroll.
          </p>
        </section>

        <section class="qd-ticket" style="--qd-copy: var(--qd-copy-1)" aria-labelledby="privacy">
          <h2 id="privacy">Your plans stay with you</h2>
          <p>
            Plans are saved in this browser (IndexedDB) and never sent anywhere. Searches go to
            the Anteater API. Clearing your browser's site data deletes your plans, so download a
            copy from My quarter if you want a backup.
          </p>
        </section>

        <section class="qd-ticket" style="--qd-copy: var(--qd-copy-7)" aria-labelledby="credits">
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
      gap: var(--qd-space-6);
      max-width: 52rem;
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
