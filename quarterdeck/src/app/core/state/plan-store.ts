import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Announcer } from '../a11y/announcer';
import { AnteaterApi } from '../api/anteater-api';
import {
  type Plan,
  type PlannedSection,
  type RefreshResult,
  addSection,
  asSchedulable,
  mergeRefresh,
  newPlan,
  nextPlanName,
  offeringAsSchedulable,
  removeSection,
} from '../../domain/plan';
import { type Conflict, conflictsBetween, findConflicts, formatDays, formatTimeRange, formatUnitRange, unitRange } from '../../domain/schedule';
import { type Offering, type Section, type Term, compareTerms, termLabel } from '../../domain/types';
import { flattenWebsoc, sectionName } from '../../domain/websoc';
import { PlanRepository } from './plan-repository';
import { TermState } from './term-state';

/** How a section relates to the plan that's open. */
export type Fit =
  | { kind: 'in-plan' }
  | { kind: 'fits' }
  | { kind: 'conflicts'; with: PlannedSection[]; conflicts: Conflict[] }
  | { kind: 'no-plan' };

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

/** A plan at a glance: units as a range, distinct courses, and how many clashes it has. */
export function planStats(plan: Plan): { units: string; courses: number; conflicts: number } {
  const live = plan.sections.filter((s) => !s.cancelled);
  return {
    units: formatUnitRange(unitRange(live.map((s) => s.units))),
    courses: new Set(live.map((s) => s.courseId)).size,
    conflicts: findConflicts(live.map(asSchedulable)).length,
  };
}

/** Describes one clash for people, e.g. "COMPSCI 161 Lecture A on Tue, Thu 2:00–3:20 pm". */
export function describeConflict(c: Conflict, other: PlannedSection): string {
  const name = sectionName(other, other);
  if (c.kind === 'final') return `${name}'s final exam`;
  return `${name} on ${formatDays(c.days)} ${formatTimeRange(c.start, c.end)}`;
}

/**
 * Every plan the student has made (all terms), the one that's open for the selected term,
 * and live conflict and unit math for it. Changes are written through to IndexedDB.
 */
@Injectable({ providedIn: 'root' })
export class PlanStore {
  private readonly repo = inject(PlanRepository);
  private readonly term = inject(TermState);
  private readonly announcer = inject(Announcer);
  private readonly api = inject(AnteaterApi);

  readonly plans = signal<Plan[]>([]);
  private readonly activeIds = signal<Record<string, string>>({});
  readonly loaded = signal(false);
  readonly persistent = this.repo.persistent;

  /** Plans for the selected term, oldest first. */
  readonly termPlans = computed(() => this.plans().filter((p) => p.termKey === this.term.key()));

  /** The plan that's open for the selected term (null until the student adds something). */
  readonly active = computed<Plan | null>(() => {
    const list = this.termPlans();
    const id = this.activeIds()[this.term.key()];
    return list.find((p) => p.id === id) ?? list[0] ?? null;
  });

  readonly sections = computed(() => this.active()?.sections ?? []);
  readonly liveSections = computed(() => this.sections().filter((s) => !s.cancelled));
  readonly conflicts = computed(() => findConflicts(this.liveSections().map(asSchedulable)));
  readonly units = computed(() => unitRange(this.liveSections().map((s) => s.units)));
  readonly unitsLabel = computed(() => formatUnitRange(this.units()));
  readonly courseCount = computed(() => new Set(this.liveSections().map((s) => s.courseId)).size);
  private readonly codes = computed(() => new Set(this.sections().map((s) => s.code)));

  /** Other terms that have plans, newest first, so a student can jump back to them. */
  readonly otherTerms = computed(() => {
    const seen = new Map<string, { term: Term; label: string; plans: number }>();
    for (const p of this.plans()) {
      if (p.termKey === this.term.key()) continue;
      const entry = seen.get(p.termKey) ?? { term: p.term, label: termLabel(p.term), plans: 0 };
      entry.plans++;
      seen.set(p.termKey, entry);
    }
    return [...seen.values()].sort((a, b) => compareTerms(b.term, a.term));
  });

  async load(): Promise<void> {
    await this.term.load();
    const [plans, activeIds] = await Promise.all([
      this.repo.allPlans(),
      this.repo.getSetting<Record<string, string>>('activePlans'),
    ]);
    this.plans.set(plans);
    this.activeIds.set(activeIds ?? {});
    this.loaded.set(true);
  }

  has(code: string): boolean {
    return this.codes().has(code);
  }

  /** Whether a section fits the open plan, and if not, what it clashes with. */
  fitFor(offering: Offering, section: Section): Fit {
    if (this.has(section.code)) return { kind: 'in-plan' };
    const planned = this.liveSections();
    if (planned.length === 0) return { kind: 'no-plan' };
    const candidate = offeringAsSchedulable(offering, section);
    const conflicts: Conflict[] = [];
    const clashing: PlannedSection[] = [];
    for (const p of planned) {
      const found = conflictsBetween(candidate, asSchedulable(p));
      if (found.length) {
        conflicts.push(...found);
        clashing.push(p);
      }
    }
    return clashing.length ? { kind: 'conflicts', with: clashing, conflicts } : { kind: 'fits' };
  }

  async add(offering: Offering, section: Section): Promise<void> {
    const plan = this.active() ?? (await this.createPlan());
    const updated = addSection(plan, offering, section, Date.now());
    if (updated === plan) return;
    await this.save(updated);
    const name = sectionName(offering, section);
    const clashes = this.conflictsFor(section.code);
    const summary = `${this.unitsLabel()} planned.`;
    this.announcer.now(
      clashes.length
        ? `Added ${name} to ${updated.name}. ${summary} It conflicts with ${clashes.join(' and ')}.`
        : `Added ${name} to ${updated.name}. ${summary} No conflicts.`,
    );
  }

  async remove(code: string): Promise<void> {
    const plan = this.active();
    const target = plan?.sections.find((s) => s.code === code);
    if (!plan || !target) return;
    await this.save(removeSection(plan, code, Date.now()));
    this.announcer.now(`Removed ${sectionName(target, target)} from ${plan.name}. ${this.unitsLabel()} planned.`);
  }

  /** Conflicts that involve one planned section, described for people. */
  conflictsFor(code: string): string[] {
    const byCode = new Map(this.sections().map((s) => [s.code, s]));
    return this.conflicts()
      .filter((c) => c.a === code || c.b === code)
      .map((c) => describeConflict(c, byCode.get(c.a === code ? c.b : c.a)!));
  }

  async createPlan(name?: string, copyFrom?: Plan): Promise<Plan> {
    const now = Date.now();
    const base = newPlan(this.term.selected(), name?.trim() || nextPlanName(this.termPlans()), newId(), now);
    const plan = copyFrom ? { ...base, sections: structuredClone(copyFrom.sections) } : base;
    await this.save(plan);
    await this.setActive(plan.id);
    return plan;
  }

  async duplicate(plan: Plan): Promise<Plan> {
    const copy = await this.createPlan(undefined, plan);
    this.announcer.now(`Made ${copy.name}, a copy of ${plan.name}. ${copy.name} is now open.`);
    return copy;
  }

  async rename(plan: Plan, name: string): Promise<void> {
    const clean = name.trim().slice(0, 40);
    if (!clean || clean === plan.name) return;
    await this.save({ ...plan, name: clean, updatedAt: Date.now() });
    this.announcer.now(`Renamed ${plan.name} to ${clean}.`);
  }

  async delete(plan: Plan): Promise<void> {
    this.plans.update((all) => all.filter((p) => p.id !== plan.id));
    await this.repo.deletePlan(plan.id);
    const next = this.termPlans()[0];
    if (next) await this.setActive(next.id);
    this.announcer.now(next ? `Deleted ${plan.name}. ${next.name} is now open.` : `Deleted ${plan.name}.`);
  }

  async setActive(id: string): Promise<void> {
    const ids = { ...this.activeIds(), [this.term.key()]: id };
    this.activeIds.set(ids);
    await this.repo.setSetting('activePlans', ids);
  }

  /** Adds a plan read from a file. Opens its term; renames it if the name is taken there. */
  async importPlan(plan: Plan): Promise<Plan> {
    const sameTerm = this.plans().filter((p) => p.termKey === plan.termKey);
    const taken = new Set(sameTerm.map((p) => p.name.toLowerCase()));
    let name = plan.name;
    if (taken.has(name.toLowerCase())) name = `${plan.name.slice(0, 29)} (imported)`;
    if (taken.has(name.toLowerCase())) name = nextPlanName(sameTerm);
    const saved: Plan = { ...plan, name };
    this.term.select(plan.term);
    await this.save(saved);
    await this.setActive(saved.id);
    return saved;
  }

  /**
   * Asks WebSoc for fresh data on every section in the open plan (one call, skipping the cache)
   * and saves the new snapshot. Throws an ApiError when the API can't be reached.
   */
  async refreshSeats(): Promise<RefreshResult | null> {
    const plan = this.active();
    if (!plan?.sections.length) return null;
    const codes = plan.sections.map((s) => s.code);
    const resp = await firstValueFrom(this.api.refreshSections(plan.term.year, plan.term.quarter, codes));
    const result = mergeRefresh(plan, flattenWebsoc(resp, plan.term.year), Date.now());
    // The plan may have changed while the request was out: fold fresh data into the latest copy.
    const latest = this.plans().find((p) => p.id === plan.id);
    if (!latest) return null;
    const fresh = new Map(result.plan.sections.map((s) => [s.code, s]));
    await this.save({
      ...latest,
      sections: latest.sections.map((s) => fresh.get(s.code) ?? s),
      seatsCheckedAt: result.plan.seatsCheckedAt,
      updatedAt: result.plan.updatedAt,
    });
    return result;
  }

  /** Saves a plan that changed elsewhere (seat refresh, import). */
  async save(plan: Plan): Promise<void> {
    this.plans.update((all) => {
      const i = all.findIndex((p) => p.id === plan.id);
      return i === -1 ? [...all, plan] : all.map((p) => (p.id === plan.id ? plan : p));
    });
    await this.repo.putPlan(plan);
  }

  newId(): string {
    return newId();
  }
}
