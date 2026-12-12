import type { Request, Response } from 'express';

import { AppError } from '../errors/AppError';
import type { BookingService } from '../services/BookingService';

interface EventIdParams {
  id: string;
}

interface BookingIdParams {
  id: string;
}

/** Reads the authenticated user id or fails loudly if auth was skipped. */
function requireUserId(req: { user?: { id: string } }): string {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 'Authentication required', 401);
  }
  return req.user.id;
}

/** HTTP adapter for ticket booking. */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request<EventIdParams>, res: Response): Promise<void> => {
    const { tickets } = req.body as { tickets: number };
    const booking = await this.bookingService.book({
      userId: requireUserId(req),
      eventId: req.params.id,
      tickets,
    });

    res.status(201).json({ booking });
  };

  listMine = async (req: Request, res: Response): Promise<void> => {
    const bookings = await this.bookingService.listMine(requireUserId(req));
    res.status(200).json({ bookings });
  };

  cancel = async (req: Request<BookingIdParams>, res: Response): Promise<void> => {
    const booking = await this.bookingService.cancel(
      requireUserId(req),
      req.params.id,
    );
    res.status(200).json({ booking });
  };
}
