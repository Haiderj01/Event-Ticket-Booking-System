import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodError, type ZodTypeAny } from 'zod';

import { AppError } from '../errors/AppError';

/** Parts of the request that may be validated. */
export type RequestSource = 'body' | 'query' | 'params';

/** Maps zod issues onto the API's `error.details` shape. */
export function toValidationError(error: ZodError): AppError {
  return new AppError(
    'VALIDATION_ERROR',
    'Validation failed',
    400,
    error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    })),
  );
}

/**
 * Validates (and replaces) a request part against a zod schema.
 * Invalid input becomes a 400 `VALIDATION_ERROR` with field details.
 */
export function validate(
  schema: ZodTypeAny,
  source: RequestSource = 'body',
): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      next(toValidationError(result.error));
      return;
    }

    // Express 5 exposes req.query as a getter, so parsed query data is
    // exposed separately instead of being written back.
    if (source === 'query') {
      req.validatedQuery = result.data;
    } else {
      req[source] = result.data;
    }

    next();
  };
}
