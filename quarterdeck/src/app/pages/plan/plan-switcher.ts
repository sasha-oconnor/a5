import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, inject, linkedSignal, signal } from '@angular/core';
import { Announcer } from '../../core/a11y/announcer';
import { RouteFocus } from '../../core/a11y/route-focus';
import { PlanStore, planStats } from '../../core/state/plan-store';
import { TermState } from '../../core/state/term-state';
import type { Plan } from '../../domain/plan';
import type { Term } from '../../domain/types';
import { Icon } from '../../shared/icon';

type Mode = 'idle' | 'rename' | 'delete';

/** "16 units, 4 courses, no conflicts" */
export function statsSentence(plan: Plan): string {
  const s = planStats(plan);
  const courses = `${s.courses} ${s.courses === 1 ? 'course' : 'courses'}`;
  const clashes = s.conflicts ? `${s.conflicts} ${s.conflicts === 1 ? 'conflict' : 'conflicts'}` : 'no conflicts';
  return `${s.units}, ${courses}, ${clashes}`;
}

/**
 * The term's plans as a radio group (arrow keys switch plans), with rename, duplicate, and
 * delete for the open one. Rename and delete open inline, never in a dialog, and focus
 * returns to the button that started them.
 */
@Component({
  selector: 'qd-plan-switcher',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: { class: 'ps qd-no-print' },
  template: `
    <h2 class="ps__title" id="ps-title">Plans for {{ term.label() }}</h2>

    <div class="ps__row">
      <fieldset class="ps__plans" aria-labelledby="ps-title">
        @for (p of store.termPlans(); track p.id) {
          <label class="ps__plan">
            <input type="radio" name="ps-plan" [value]="p.id" [checked]="p.id === active()?.id" (change)="open(p)" />
            <span class="ps__name">{{ p.name }}</span>
            <span class="ps__meta">{{ meta(p) }}</span>
          </label>
        }
      </fieldset>
      <button type="button" class="qd-btn qd-btn--sm" (click)="create()"><qd-icon name="plus" />New plan</button>
    </div>

    @if (active(); as a) {
      @switch (mode()) {
        @case ('rename') {
          <form class="ps__form" (submit)="saveName($event, a)" novalidate>
            <div class="qd-field">
              <label class="qd-label" for="ps-name">New name for {{ a.name }}</label>
              <input
                id="ps-name"
                class="qd-input"
                maxlength="40"
                autocomplete="off"
                [value]="a.name"
                [attr.aria-invalid]="!!nameError()"
                [attr.aria-describedby]="nameError() ? 'ps-name-error' : null"
                (keydown.escape)="cancel('ps-rename')"
              />
            </div>
            <button type="submit" class="qd-btn qd-btn--primary qd-btn--sm">Save name</button>
            <button type="button" class="qd-btn qd-btn--sm" (click)="cancel('ps-rename')">Cancel</button>
            @if (nameError(); as e) {
              <p class="qd-error ps__error" id="ps-name-error"><qd-icon name="alert" />{{ e }}</p>
            }
          </form>
        }
        @case ('delete') {
          <div class="ps__confirm" role="group" aria-labelledby="ps-confirm">
            <p id="ps-confirm">
              <strong>Delete {{ a.name }}{{ a.sections.length ? ' and its ' + count(a.sections.length, 'section') : '' }}?</strong>
              This can't be undone, so download the plan file first if you might want it back.
            </p>
            <button type="button" class="qd-btn qd-btn--danger qd-btn--sm" (click)="confirmDelete(a)">
              <qd-icon name="trash" />Delete {{ a.name }}
            </button>
            <button type="button" id="ps-keep" class="qd-btn qd-btn--sm" (click)="cancel('ps-delete')">Keep it</button>
          </div>
        }
        @default {
          <div class="ps__actions">
            <button type="button" id="ps-rename" class="qd-link-btn" (click)="startRename()">
              <qd-icon name="pencil" />Rename<span class="visually-hidden"> {{ a.name }}</span>
            </button>
            <button type="button" class="qd-link-btn" (click)="duplicate(a)">
              <qd-icon name="copy" />Duplicate<span class="visually-hidden"> {{ a.name }}</span>
            </button>
            <button type="button" id="ps-delete" class="qd-link-btn" (click)="startDelete()">
              <qd-icon name="trash" />Delete<span class="visually-hidden"> {{ a.name }}</span>
            </button>
          </div>
        }
      }
    }

    @if (store.otherTerms().length) {
      <p class="ps__other">
        Also planned:
        @for (t of store.otherTerms(); track t.label; let last = $last) {
          <button type="button" class="qd-link-btn" (click)="switchTerm(t.term, t.label)">{{ t.label }}</button
          >{{ last ? '' : ',' }}
        }
      </p>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--qd-space-3);
    }
    .ps__row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--qd-space-3) var(--qd-space-4);
    }
    .ps__title {
      font-size: var(--qd-text-lg);
    }
    .ps__plans {
      display: flex;
      flex-wrap: wrap;
      gap: var(--qd-space-3);
      margin: 0;
      padding: 0 var(--qd-btn-offset) var(--qd-btn-offset) 0;
      border: 0;
      min-width: 0;
    }
    .ps__plan {
      position: relative;
      display: grid;
      gap: 0.1rem;
      min-width: 9rem;
      padding: 0.45rem 0.85rem 0.5rem;
      border: var(--qd-rule) solid var(--qd-ink);
      border-radius: var(--qd-radius-sm);
      background: var(--qd-paper);
      cursor: pointer;
      box-shadow:
        var(--qd-btn-offset) var(--qd-btn-offset) 0 0 var(--qd-ground-deep),
        var(--qd-btn-offset) var(--qd-btn-offset) 0 var(--qd-rule) var(--qd-ink);
      transition: transform var(--qd-fast) var(--qd-ease-out), box-shadow var(--qd-fast) var(--qd-ease-out);
      input {
        position: absolute;
        inset: 0;
        opacity: 0;
        margin: 0;
        cursor: pointer;
      }
      &:hover {
        background: var(--qd-paper-tint);
      }
      &:has(input:checked) {
        background: var(--qd-ink);
        color: var(--qd-paper);
        transform: translate(var(--qd-btn-offset), var(--qd-btn-offset));
        box-shadow: none;
      }
      &:has(input:focus-visible) {
        outline: 3px solid var(--qd-blue);
        outline-offset: 3px;
      }
    }
    .ps__name {
      font-family: var(--qd-font-display);
      font-weight: 700;
      overflow-wrap: anywhere;
    }
    .ps__meta {
      font-family: var(--qd-font-mono);
      font-size: var(--qd-text-xs);
    }
    .ps__actions,
    .ps__form,
    .ps__confirm {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: var(--qd-space-2) var(--qd-space-4);
    }
    .ps__form .qd-field {
      flex: 1 1 14rem;
      max-width: 22rem;
    }
    .ps__error,
    .ps__confirm p {
      flex-basis: 100%;
    }
    .ps__confirm {
      padding: var(--qd-space-3) var(--qd-space-4);
      border: var(--qd-rule) dashed var(--qd-bad);
      border-radius: var(--qd-radius-sm);
      background: var(--qd-paper);
    }
    .ps__other {
      font-size: var(--qd-text-sm);
    }
  `,
})
export class PlanSwitcher {
  protected readonly store = inject(PlanStore);
  protected readonly term = inject(TermState);
  private readonly announcer = inject(Announcer);
  private readonly routeFocus = inject(RouteFocus);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly injector = inject(Injector);

  protected readonly active = this.store.active;
  /** Rename or delete in progress; closes when another plan (or term) opens. */
  protected readonly mode = linkedSignal<string | undefined, Mode>({
    source: () => this.active()?.id,
    computation: () => 'idle',
  });
  protected readonly nameError = signal<string | null>(null);

  protected meta(plan: Plan): string {
    const s = planStats(plan);
    return `${s.units} · ${this.count(s.courses, 'course')}`;
  }

  protected count(n: number, noun: string): string {
    return `${n} ${noun}${n === 1 ? '' : 's'}`;
  }

  protected async open(plan: Plan): Promise<void> {
    this.mode.set('idle');
    await this.store.setActive(plan.id);
    this.announcer.announce(`${plan.name} is open: ${statsSentence(plan)}.`);
  }

  protected async create(): Promise<void> {
    this.mode.set('idle');
    const plan = await this.store.createPlan();
    this.announcer.now(`Made ${plan.name}. It's open and empty, so add sections from Find classes.`);
  }

  protected async duplicate(plan: Plan): Promise<void> {
    await this.store.duplicate(plan);
  }

  protected startRename(): void {
    this.nameError.set(null);
    this.mode.set('rename');
    this.focus('#ps-name', true);
  }

  protected async saveName(event: Event, plan: Plan): Promise<void> {
    event.preventDefault();
    const input = this.host.nativeElement.querySelector('#ps-name') as HTMLInputElement | null;
    const name = (input?.value ?? '').trim();
    if (!name) {
      this.nameError.set('Enter a name, or press Cancel to keep this one.');
      input?.focus();
      return;
    }
    const clash = this.store.termPlans().find((p) => p.id !== plan.id && p.name.toLowerCase() === name.toLowerCase());
    if (clash) {
      this.nameError.set(`${clash.name} is already a plan for ${this.term.label()}. Pick another name.`);
      input?.focus();
      return;
    }
    await this.store.rename(plan, name);
    this.mode.set('idle');
    this.focus('#ps-rename');
  }

  protected startDelete(): void {
    this.mode.set('delete');
    this.focus('#ps-keep');
  }

  protected async confirmDelete(plan: Plan): Promise<void> {
    this.mode.set('idle');
    await this.store.delete(plan);
    // Focus the plan that opened instead, or the page heading if none are left.
    afterNextRender(
      () => {
        const next = this.host.nativeElement.querySelector('input[name="ps-plan"]:checked') as HTMLElement | null;
        if (next) next.focus();
        else this.routeFocus.focusHeading();
      },
      { injector: this.injector },
    );
  }

  protected cancel(returnTo: string): void {
    this.mode.set('idle');
    this.nameError.set(null);
    this.focus(`#${returnTo}`);
  }

  protected switchTerm(term: Term, label: string): void {
    this.term.select(term);
    this.announcer.now(`Switched to ${label}.`);
  }

  private focus(selector: string, select = false): void {
    afterNextRender(
      () => {
        const el = this.host.nativeElement.querySelector(selector) as HTMLInputElement | null;
        el?.focus();
        if (select) el?.select();
      },
      { injector: this.injector },
    );
  }
}
