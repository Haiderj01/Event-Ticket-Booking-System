import type { Request, Response } from 'express';

import { AppError } from '../errors/AppError';
import type { BookingService } from '../services/BookingService';

interface EventIdParams {
  id: string;
}

/** HTTP adapter for ticket booking. */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request<EventIdParams>, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError('UNAUTHENTICATED', 'Authentication required', 401);
    }

    const { tickets } = req.body as { tickets: number };
    const booking = await this.bookingService.book({
      userId: req.user.id,
      eventId: req.params.id,
      tickets,
    });

    res.status(201).json({ booking });
  };
}
