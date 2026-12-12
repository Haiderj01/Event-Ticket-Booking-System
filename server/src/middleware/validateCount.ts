import type { RequestHandler } from 'express';
import { z } from 'zod';

import { AppError } from '../errors/AppError';

const positiveIntSchema = z.number().int().min(1);

/**
 * Builds a middleware that validates a positive-integer body field and
 * replaces the body with only that field, returning the given error code.
 */
export function validatePositiveInt(
  field: string,
  code: string,
  message: string,
): RequestHandler {
  return (req, _res, next) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const result = positiveIntSchema.safeParse(body[field]);

    if (!result.success) {
      next(new AppError(code, message, 400, [{ path: field, message }]));
      return;
    }

    req.body = { [field]: result.data };
    next();
  };
}

export const validateTicketCount = validatePositiveInt(
  'tickets',
  'INVALID_TICKET_COUNT',
  'Tickets must be a whole number of at least 1',
);

export const validateSeatCount = validatePositiveInt(
  'seats',
  'INVALID_SEAT_COUNT',
  'Seats must be a whole number of at least 1',
);
