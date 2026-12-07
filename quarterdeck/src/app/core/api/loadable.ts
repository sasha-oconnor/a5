import { type Signal, computed, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { type Observable, catchError, map, of, startWith, switchMap } from 'rxjs';
import { type ApiError, toApiError } from './api-error';

export interface Loadable<T> {
  status: 'idle' | 'loading' | 'ready' | 'error';
  value: T | null;
  error: ApiError | null;
}

export interface LoadableRef<T> {
  state: Signal<Loadable<T>>;
  /** Run the same request again (after an error). */
  retry(): void;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Fetches whenever `source` changes (null means "nothing to fetch") and exposes the result as a
 * signal with loading and error states. A newer request cancels an older one in flight.
 * Call from an injection context (a field initializer or constructor).
 */
export function loadable<S, T>(source: () => S | null, fetch: (s: S) => Observable<T>): LoadableRef<T> {
  const attempt = signal(0);
  const request = computed(() => ({ s: source(), n: attempt() }), {
    equal: (a, b) => a.n === b.n && same(a.s, b.s),
  });
  const state = toSignal(
    toObservable(request).pipe(
      switchMap(({ s }) =>
        s === null
          ? of<Loadable<T>>({ status: 'idle', value: null, error: null })
          : fetch(s).pipe(
              map((value): Loadable<T> => ({ status: 'ready', value, error: null })),
              catchError((e: unknown) => of<Loadable<T>>({ status: 'error', value: null, error: toApiError(e) })),
              startWith<Loadable<T>>({ status: 'loading', value: null, error: null }),
            ),
      ),
    ),
    { initialValue: { status: 'loading', value: null, error: null } },
  );
  return { state, retry: () => attempt.update((n) => n + 1) };
}
