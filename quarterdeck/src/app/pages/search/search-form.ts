import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { DIVISIONS, GE_CATEGORIES, type SearchMode, SearchState } from '../../core/state/search-state';
import { Icon, type IconName } from '../../shared/icon';
import { type SearchScope, cleanCourseNumber } from './search-scope';

interface FieldError {
  field: string;
  message: string;
}

const MODES: readonly { value: SearchMode; label: string; icon: IconName }[] = [
  { value: 'dept', label: 'Department', icon: 'book' },
  { value: 'ge', label: 'GE category', icon: 'stack' },
  { value: 'instructor', label: 'Instructor', icon: 'person' },
  { value: 'title', label: 'Course title', icon: 'search' },
];

/**
 * The request form: pick what you know (department, GE, instructor, or words in the title),
 * then Search. Nothing is fetched until Search, which keeps API use low. Fields follow the
 * URL, so Back restores them.
 */
@Component({
  selector: 'qd-search-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: { class: 'qd-ticket req' },
  templateUrl: './search-form.html',
  styleUrl: './search-form.scss',
})
export class SearchForm {
  private readonly state = inject(SearchState);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  /** The search in the URL right now (null before the first search). */
  readonly scope = input<SearchScope | null>(null);
  readonly search = output<SearchScope>();

  protected readonly modes = MODES;
  protected readonly divisions = DIVISIONS;
  protected readonly geCategories = GE_CATEGORIES;
  protected readonly depts = this.state.departments;

  protected readonly mode = linkedSignal<SearchMode>(() => this.scope()?.mode ?? this.state.lastMode());
  protected readonly dept = linkedSignal(() => this.scope()?.dept ?? '');
  protected readonly num = linkedSignal(() => this.scope()?.num ?? '');
  protected readonly level = linkedSignal<string>(() => this.scope()?.level ?? '');
  protected readonly ge = linkedSignal(() => this.scope()?.ge ?? '');
  protected readonly instructor = linkedSignal(() => this.scope()?.instructor ?? '');
  protected readonly q = linkedSignal(() => this.scope()?.q ?? '');
  protected readonly error = signal<FieldError | null>(null);

  protected value(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }

  protected setMode(mode: SearchMode): void {
    this.mode.set(mode);
    this.state.lastMode.set(mode);
    this.error.set(null);
  }

  protected retryDepartments(): void {
    this.state.retryDepartments();
  }

  protected invalid(field: string): true | null {
    return this.error()?.field === field ? true : null;
  }

  protected describedBy(field: string, hint?: string): string | null {
    const ids = [hint, this.error()?.field === field ? 'req-error' : null].filter(Boolean);
    return ids.length ? ids.join(' ') : null;
  }

  protected submit(event: Event): void {
    event.preventDefault();
    const result = this.read();
    if ('field' in result) {
      this.error.set(result);
      afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>(`#${result.field}`)?.focus(), {
        injector: this.injector,
      });
      return;
    }
    this.error.set(null);
    this.search.emit(result);
  }

  private read(): SearchScope | FieldError {
    switch (this.mode()) {
      case 'dept': {
        const dept = this.dept().trim().toUpperCase();
        if (!dept) return { field: 'req-dept', message: 'Choose a department to search.' };
        const raw = this.num().trim();
        const num = raw ? cleanCourseNumber(raw) : null;
        if (raw && !num) return { field: 'req-num', message: 'Course numbers look like 161, 45C, or H198.' };
        const level = this.level();
        return {
          mode: 'dept',
          dept,
          ...(num ? { num } : {}),
          ...(!num && (level === 'LowerDiv' || level === 'UpperDiv' || level === 'Graduate') ? { level } : {}),
        };
      }
      case 'ge':
        return this.ge() ? { mode: 'ge', ge: this.ge() } : { field: 'req-ge', message: 'Choose a GE category to search.' };
      case 'instructor': {
        const name = this.instructor().replace(/\s+/g, ' ').trim();
        return name.length >= 2
          ? { mode: 'instructor', instructor: name }
          : { field: 'req-instructor', message: "Type at least two letters of the instructor's last name." };
      }
      case 'title': {
        const q = this.q().replace(/\s+/g, ' ').trim();
        return q.length >= 2
          ? { mode: 'title', q }
          : { field: 'req-q', message: 'Type at least two letters of a word in the course title.' };
      }
    }
  }
}
