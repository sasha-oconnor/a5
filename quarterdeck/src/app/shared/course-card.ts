import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlanStore } from '../core/state/plan-store';
import { courseLink } from '../domain/slug';
import type { Offering, Section } from '../domain/types';
import { courseUnits } from '../domain/websoc';
import { Icon } from './icon';
import { Timetable } from './timetable';

/**
 * A course as a ticket: code and title (linking to the course page) above the perforation,
 * its sections below as a timetable. A course already in the open plan takes that course's
 * carbon-copy color and says so.
 */
@Component({
  selector: 'qd-course-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Timetable, Icon],
  host: {
    class: 'qd-ticket qd-course',
    '[style.--qd-copy]': 'copy()',
  },
  template: `
    <header class="qd-course__head">
      <h3 class="qd-course__title">
        <a [routerLink]="link()">
          <span class="qd-course__code">{{ offering().dept }} {{ offering().number }}</span
          ><span class="visually-hidden">: </span><span class="qd-course__name">{{ offering().title }}</span>
        </a>
      </h3>
      <p class="qd-course__meta">
        <span>{{ units() }}</span>
        <span aria-hidden="true">·</span>
        <span>{{ offering().sections.length }} {{ offering().sections.length === 1 ? 'section' : 'sections' }}</span>
        @if (context() === 'browse' && planned(); as p) {
          <span class="qd-stamp qd-stamp--plain"><qd-icon name="ticket" />In {{ p }}</span>
        }
      </p>
    </header>
    <div class="qd-perf" aria-hidden="true"></div>
    <qd-timetable [offering]="offering()" [sections]="shown()" [context]="context()" />
    @if (hidden() > 0) {
      <p class="qd-course__note">
        {{ hidden() }} more {{ hidden() === 1 ? 'section is' : 'sections are' }} hidden by your refiners.
      </p>
    }
  `,
  styles: `
    :host {
      display: block;
    }
  `,
})
export class CourseCard {
  private readonly store = inject(PlanStore);

  readonly offering = input.required<Offering>();
  /** Sections to show; defaults to all of them. */
  readonly sections = input<readonly Section[] | null>(null);
  /** 'plan' on My quarter, where every course shown is already planned. */
  readonly context = input<'browse' | 'plan'>('browse');

  protected readonly shown = computed(() => this.sections() ?? this.offering().sections);
  protected readonly hidden = computed(() => this.offering().sections.length - this.shown().length);
  protected readonly link = computed(() => courseLink(this.offering().dept, this.offering().number));
  protected readonly units = computed(() => courseUnits(this.offering().sections));

  private readonly plannedSection = computed(() =>
    this.store.sections().find((s) => s.courseId === this.offering().courseId),
  );
  protected readonly planned = computed(() => (this.plannedSection() ? (this.store.active()?.name ?? null) : null));
  protected readonly copy = computed(() => {
    const p = this.plannedSection();
    return p ? `var(--qd-copy-${p.colorIndex})` : null;
  });
}
