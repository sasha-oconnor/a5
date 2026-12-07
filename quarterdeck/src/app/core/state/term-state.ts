import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { Term } from '../../domain/types';
import { parseTermKey, termKey, termLabel } from '../../domain/types';
import { AnteaterApi } from '../api/anteater-api';
import { PlanRepository } from './plan-repository';

/** Newest term in WebSoc when this was built; used until the live term list loads. */
export const FALLBACK_TERM: Term = { year: '2027', quarter: 'Winter' };
const RECENT_TERMS = 6;

/** Which term the whole app is looking at, and the list of terms to choose from. */
@Injectable({ providedIn: 'root' })
export class TermState {
  private readonly api = inject(AnteaterApi);
  private readonly repo = inject(PlanRepository);
  private chosen = false;

  readonly terms = signal<Term[]>([FALLBACK_TERM]);
  readonly selected = signal<Term>(FALLBACK_TERM);
  readonly key = computed(() => termKey(this.selected()));
  readonly label = computed(() => termLabel(this.selected()));

  /**
   * Restores the saved term (fast, local) and starts loading the live term list without
   * waiting for it, so a slow or missing network never holds up the first paint.
   */
  async load(): Promise<void> {
    const saved = parseTermKey(await this.repo.getSetting<string>('term'));
    if (saved) {
      this.chosen = true;
      this.setSelected(saved);
      this.include(saved);
    }
    void this.loadTerms();
  }

  private async loadTerms(): Promise<void> {
    try {
      const all = await firstValueFrom(this.api.terms());
      const recent: Term[] = all.slice(0, RECENT_TERMS).map((t) => ({ year: t.year, quarter: t.quarter }));
      if (!recent.length) return;
      const current = this.selected();
      if (this.chosen && !recent.some((t) => termKey(t) === termKey(current))) recent.push(current);
      this.terms.set(recent);
      if (!this.chosen) this.setSelected(recent[0]);
    } catch {
      // Offline or API trouble: keep the fallback list. Search shows its own error if it fails.
    }
  }

  /** The student picked a term (header picker, or a shared link that names one). */
  select(term: Term): void {
    this.chosen = true;
    this.include(term);
    if (termKey(term) === this.key()) return;
    this.setSelected(term);
    void this.repo.setSetting('term', termKey(term));
  }

  selectKey(key: string): boolean {
    const t = parseTermKey(key);
    if (t) this.select(t);
    return !!t;
  }

  private setSelected(term: Term): void {
    if (termKey(term) !== this.key()) this.selected.set(term);
  }

  /** Makes sure a term is in the picker list (e.g. an older term from a shared link). */
  private include(term: Term): void {
    if (!this.terms().some((t) => termKey(t) === termKey(term))) this.terms.update((list) => [...list, term]);
  }
}
