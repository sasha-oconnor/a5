import { HttpErrorResponse } from '@angular/common/http';

export type ApiErrorKind = 'offline' | 'rate-limited' | 'not-found' | 'invalid' | 'server';

/** A failed Anteater API call, classified so the UI can say what happened and what to do. */
export class ApiError extends Error {
  constructor(
    readonly kind: ApiErrorKind,
    message: string,
    readonly status = 0,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** Plain-language explanation and the recovery, for error states. */
  get advice(): string {
    switch (this.kind) {
      case 'offline':
        return "Couldn't reach the Anteater API. Check your connection, then try again.";
      case 'rate-limited':
        return 'The Anteater API is limiting requests from your network right now. Wait a minute, then try again.';
      case 'not-found':
        return this.message || "That wasn't found in the Anteater API.";
      case 'invalid':
        return this.message || 'The Anteater API rejected that search. Try different filters.';
      default:
        return 'The Anteater API had a problem answering. Try again in a moment.';
    }
  }
}

export function toApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (err instanceof HttpErrorResponse) {
    const body = err.error as { message?: string } | null;
    const message = typeof body?.message === 'string' ? body.message : '';
    if (err.status === 0) return new ApiError('offline', message, 0);
    if (err.status === 429) return new ApiError('rate-limited', message, 429);
    if (err.status === 404) return new ApiError('not-found', message, 404);
    if (err.status === 400 || err.status === 422) return new ApiError('invalid', message, err.status);
    return new ApiError('server', message, err.status);
  }
  return new ApiError('server', err instanceof Error ? err.message : String(err));
}
