import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { END_OPTIONS, type Refiners, START_OPTIONS, SearchState, WEEKDAYS } from '../../core/state/search-state';
import { DAY_LONG, DAY_SHORT } from '../../domain/schedule';
import { sectionTypeLabel } from '../../domain/websoc';
import { Icon } from '../../shared/icon';

/**
 * Refiners narrow the sections already loaded, instantly and without another API call.
 * On phones they fold behind a "Refine results" button; on wider screens they stay open.
 */
@Component({
  selector: 'qd-refine-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  templateUrl: './refine-panel.html',
  styleUrl: './refine-panel.scss',
})
export class RefinePanel {
  protected readonly state = inject(SearchState);

  /** Section types present in the results, e.g. ['Lec', 'Dis']. */
  readonly types = input<readonly string[]>([]);
  readonly hasPlan = input(false);

  protected readonly open = signal(false);
  protected readonly r = this.state.refiners;
  protected readonly count = this.state.activeRefiners;
  protected readonly weekdays = WEEKDAYS;
  protected readonly dayShort = DAY_SHORT;
  protected readonly dayLong = DAY_LONG;
  protected readonly startOptions = START_OPTIONS;
  protected readonly endOptions = END_OPTIONS;
  protected readonly typeOptions = computed(() =>
    this.types().map((t) => ({ value: t, label: sectionTypeLabel(t) })),
  );

  protected checked(event: Event): boolean {
    return (event.target as HTMLInputElement).checked;
  }

  protected minutes(event: Event): number | null {
    const v = (event.target as HTMLSelectElement).value;
    return v === '' ? null : Number(v);
  }

  protected value(event: Event): string {
    return (event.target as HTMLSelectElement).value;
  }

  protected set<K extends keyof Refiners>(key: K, value: Refiners[K]): void {
    this.state.update({ [key]: value } as Partial<Refiners>);
  }
}
