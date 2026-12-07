import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { Announcer } from '../../core/a11y/announcer';
import type { ApiTermCalendar } from '../../core/api/anteater.types';
import { PlanStore } from '../../core/state/plan-store';
import { holidaysFor } from '../../domain/holidays';
import { type IcsSection, buildIcs } from '../../domain/ics';
import { type Plan, exportPlanJson, parsePlanImport } from '../../domain/plan';
import { formatDate } from '../../domain/schedule';
import { termLabel } from '../../domain/types';
import { instructorDisplay, sectionName } from '../../domain/websoc';
import { Icon } from '../../shared/icon';

const MAX_IMPORT_BYTES = 512 * 1024;

/** "Plan A" -> "plan-a" */
function slug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plan';
}

/**
 * Getting a plan out of the browser and back in: a calendar file (.ics) for Google, Apple, or
 * Outlook; a plan file (.json) as a backup; printing; and importing a plan file.
 */
@Component({
  selector: 'qd-plan-export',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: { class: 'px' },
  template: `
    @if (plan(); as p) {
      @if (p.sections.length) {
        <div class="px__item">
          <button type="button" class="qd-btn qd-btn--primary" [disabled]="!calendar()" (click)="downloadIcs(p)">
            <qd-icon name="calendar" />Download calendar file
          </button>
          @if (icsError(); as e) {
            <p class="qd-error" role="alert"><qd-icon name="alert" />{{ e }}</p>
          }
          @if (calendar(); as c) {
            <p class="qd-hint">
              For Google Calendar, Apple Calendar, or Outlook. Classes repeat weekly from {{ date(c.instructionStart) }} to
              {{ date(c.instructionEnd) }} and skip holidays. Each final is its own event.
            </p>
          } @else {
            <p class="qd-hint">This needs the term's key dates, which haven't loaded yet.</p>
          }
          <details class="px__how">
            <summary>How to add it to your calendar</summary>
            <ul>
              <li><strong>Google Calendar</strong> on a computer: Settings, then Import &amp; export, then choose the file.</li>
              <li><strong>Apple Calendar</strong>: on a Mac, File, then Import. On an iPhone, open the file and tap Add All.</li>
              <li><strong>Outlook</strong>: Add calendar, then Upload from file.</li>
            </ul>
            <p>Import into a new calendar of its own, so you can delete it in one step if your plan changes.</p>
          </details>
        </div>
        <div class="px__item">
          <button type="button" class="qd-btn" (click)="downloadJson(p)"><qd-icon name="download" />Download plan file</button>
          <p class="qd-hint">A backup (.json) you can import later, or in another browser.</p>
        </div>
      }
    }
    <div class="px__item">
      <button type="button" class="qd-btn" (click)="picker.click()"><qd-icon name="upload" />Import a plan file</button>
      <input #picker type="file" accept=".json,application/json" hidden (change)="importFile($event)" />
      @if (importError(); as e) {
        <p class="qd-error" role="alert"><qd-icon name="alert" />{{ e }}</p>
      }
    </div>
    @if (plan()?.sections?.length) {
      <div class="px__item">
        <button type="button" class="qd-btn" (click)="print()"><qd-icon name="print" />Print this plan</button>
      </div>
    }
    @if (done(); as d) {
      <p class="px__done"><qd-icon name="check" /><span>{{ d }}</span></p>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--qd-space-4);
    }
    @container export (min-width: 44rem) {
      :host {
        grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
        gap: var(--qd-space-4) var(--qd-space-7);
        align-items: start;
      }
      .px__item:first-child {
        grid-row: span 3;
      }
      .px__done {
        grid-column: 1 / -1;
      }
    }
    .px__item {
      display: grid;
      gap: var(--qd-space-2);
      justify-items: start;
    }
    .px__how {
      font-size: var(--qd-text-sm);
      summary {
        min-height: 2rem;
        padding-block: 0.25rem;
        color: var(--qd-blue);
        font-weight: 650;
        text-decoration: underline;
        text-underline-offset: 0.2em;
        cursor: pointer;
      }
      ul {
        display: grid;
        gap: var(--qd-space-1);
        margin: var(--qd-space-2) 0;
        padding-left: 1.1rem;
      }
    }
    .px__done {
      display: flex;
      gap: var(--qd-space-2);
      align-items: flex-start;
      color: var(--qd-ok);
      font-size: var(--qd-text-sm);
      font-weight: 650;
      overflow-wrap: anywhere;
      svg {
        width: 1.15em;
        height: 1.15em;
        flex: none;
        margin-top: 0.15em;
      }
    }
  `,
})
export class PlanExport {
  private readonly store = inject(PlanStore);
  private readonly announcer = inject(Announcer);
  private readonly document = inject(DOCUMENT);

  readonly plan = input<Plan | null>(null);
  /** The plan term's key dates; null until they load (the calendar file needs them). */
  readonly calendar = input<ApiTermCalendar | null>(null);

  protected readonly importError = signal<string | null>(null);
  protected readonly icsError = signal<string | null>(null);
  protected readonly done = signal<string | null>(null);
  protected date = formatDate;

  protected downloadIcs(plan: Plan): void {
    const cal = this.calendar();
    if (!cal) return;
    const sections: IcsSection[] = plan.sections
      .filter((s) => !s.cancelled)
      .map((s) => ({
        code: s.code,
        courseKey: s.courseId,
        summary: sectionName(s, s),
        title: s.title,
        instructors: s.instructors.filter((n) => n !== 'STAFF').map(instructorDisplay),
        meetings: s.meetings,
        final: s.final,
        finalSummary: `Final exam: ${s.dept} ${s.number}`,
      }));
    const ics = buildIcs({
      calendarName: `${plan.name}, ${termLabel(plan.term)}`,
      termKey: plan.termKey,
      instructionStart: cal.instructionStart,
      instructionEnd: cal.instructionEnd,
      holidays: holidaysFor(plan.termKey),
      sections,
    });
    if (ics.events === 0) {
      this.done.set(null);
      this.icsError.set("None of these sections has a set meeting time or final yet, so there's nothing to put on a calendar.");
      return;
    }
    this.icsError.set(null);
    const file = `quarterdeck-${slug(plan.termKey)}-${slug(plan.name)}.ics`;
    this.save(file, ics.text, 'text/calendar;charset=utf-8');
    const left = ics.skippedTba
      ? ` ${ics.skippedTba} ${ics.skippedTba === 1 ? 'meeting has' : 'meetings have'} no set time, so ${ics.skippedTba === 1 ? "it isn't" : "they aren't"} included.`
      : '';
    this.report(`Downloaded ${file} with ${ics.events} ${ics.events === 1 ? 'event' : 'events'}.${left}`);
  }

  protected downloadJson(plan: Plan): void {
    const file = `quarterdeck-${slug(plan.termKey)}-${slug(plan.name)}.json`;
    this.save(file, exportPlanJson(plan), 'application/json');
    this.report(`Downloaded ${file}. Import it here any time to get ${plan.name} back.`);
  }

  protected async importFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.done.set(null);
    if (file.size > MAX_IMPORT_BYTES) {
      this.importError.set("That file is too big to be a Quarterdeck plan. Choose a plan file you downloaded here.");
      return;
    }
    const result = parsePlanImport(await file.text(), this.store.newId(), Date.now());
    if (!result.ok) {
      this.importError.set(result.error);
      return;
    }
    this.importError.set(null);
    const saved = await this.store.importPlan(result.plan);
    const n = saved.sections.length;
    this.report(`Imported ${saved.name} for ${termLabel(saved.term)}, with ${n} ${n === 1 ? 'section' : 'sections'}. It's open now.`);
  }

  protected print(): void {
    this.document.defaultView?.print();
  }

  private report(message: string): void {
    this.done.set(message);
    this.announcer.now(message);
  }

  private save(filename: string, text: string, type: string): void {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = this.document.createElement('a');
    a.href = url;
    a.download = filename;
    a.hidden = true;
    this.document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
