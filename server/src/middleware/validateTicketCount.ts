import type { RequestHandler } from 'express';
import { z } from 'zod';

import { AppError } from '../errors/AppError';

const ticketCountSchema = z.number().int().min(1);

/** Validates `{ tickets }` and returns 400 INVALID_TICKET_COUNT when invalid. */
export const validateTicketCount: RequestHandler = (req, _res, next) => {
  const result = ticketCountSchema.safeParse((req.body as { tickets?: unknown })?.tickets);

  if (!result.success) {
    next(
      new AppError(
        'INVALID_TICKET_COUNT',
        'Tickets must be a whole number of at least 1',
        400,
        [{ path: 'tickets', message: 'Tickets must be a whole number of at least 1' }],
      ),
    );
    return;
  }

  req.body = { tickets: result.data };
  next();
};
