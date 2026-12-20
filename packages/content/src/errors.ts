import type { ApiErrorCode } from './types.js';

/** Any failed Content API call. `code` matches the API's `error.code`. */
export class ContentApiError extends Error {
  override readonly name = 'ContentApiError';
  /** HTTP status, or 0 when the request never got an answer. */
  readonly status: number;
  readonly code: ApiErrorCode;
  /** Seconds to wait before trying again, from the `Retry-After` header. */
  readonly retryAfter: number | null;

  constructor(status: number, code: ApiErrorCode, message: string, retryAfter: number | null = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

export const isContentApiError = (error: unknown): error is ContentApiError => error instanceof ContentApiError;
