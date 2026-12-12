/** A single field-level problem returned inside `error.details`. */
export interface ErrorDetail {
  /** Dot-path to the offending field, e.g. `price` or `items.0.id`. */
  path: string;
  /** Human-readable explanation of the problem. */
  message: string;
}

/**
 * Base class for all expected application errors.
 * The central error handler turns these into the standard API error JSON.
 */
export class AppError extends Error {
  readonly code: string;
  readonly httpStatus: number;
  readonly details: ErrorDetail[];

  constructor(
    code: string,
    message: string,
    httpStatus: number,
    details: ErrorDetail[] = [],
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.details = details;
    Error.captureStackTrace(this, AppError);
  }
}
