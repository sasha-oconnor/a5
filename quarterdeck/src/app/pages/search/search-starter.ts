import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlanStore } from '../../core/state/plan-store';
import { GE_CATEGORIES } from '../../core/state/search-state';
import { Icon } from '../../shared/icon';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** What the search page shows before the first search: quick starts and how it works. */
@Component({
  selector: 'qd-search-starter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Icon],
  templateUrl: './search-starter.html',
  styleUrl: './search-starter.scss',
})
export class SearchStarter {
  private readonly store = inject(PlanStore);

  protected readonly planSummary = computed(() => {
    const plan = this.store.active();
    if (!plan || !this.store.liveSections().length) return null;
    const clashes = this.store.conflicts().length;
    return {
      name: plan.name,
      text: `${plural(this.store.courseCount(), 'course', 'courses')}, ${this.store.unitsLabel()}, ${
        clashes ? plural(clashes, 'conflict', 'conflicts') : 'no conflicts'
      }`,
    };
  });

  protected readonly picks = [
    { label: 'COMPSCI', hint: 'Computer Science', params: { dept: 'COMPSCI' } },
    { label: 'I&C SCI', hint: 'Information and Computer Science', params: { dept: 'I&C SCI' } },
    { label: 'IN4MTX', hint: 'Informatics', params: { dept: 'IN4MTX' } },
    { label: 'STATS', hint: 'Statistics', params: { dept: 'STATS' } },
    { label: 'WRITING', hint: 'Writing', params: { dept: 'WRITING' } },
  ];

  protected readonly gePicks = GE_CATEGORIES.filter((g) => ['GE-2', 'GE-3', 'GE-4', 'GE-7'].includes(g.value)).map(
    (g) => ({ label: g.label.split(':')[0], hint: g.label.split(': ')[1], params: { ge: g.value } }),
  );
}
