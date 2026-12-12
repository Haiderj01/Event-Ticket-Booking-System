import type { Request, Response } from 'express';

import type { CreateEventInput, UpdateEventInput } from '../repositories/EventRepository';
import type { EventService } from '../services/EventService';
import type { SearchEventsQuery } from '../validators/search';

interface EventIdParams {
  id: string;
}

/** HTTP adapter for event CRUD. */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventService.create(req.body as CreateEventInput);
    res.status(201).json({ event });
  };

  list = async (_req: Request, res: Response): Promise<void> => {
    const events = await this.eventService.listUpcoming();
    res.status(200).json({ events });
  };

  search = async (req: Request, res: Response): Promise<void> => {
    const filters = req.validatedQuery as SearchEventsQuery;
    const events = await this.eventService.search(filters);
    res.status(200).json({ events });
  };

  update = async (req: Request<EventIdParams>, res: Response): Promise<void> => {
    const event = await this.eventService.update(
      req.params.id,
      req.body as UpdateEventInput,
    );
    res.status(200).json({ event });
  };

  remove = async (req: Request<EventIdParams>, res: Response): Promise<void> => {
    await this.eventService.remove(req.params.id);
    res.status(200).json({ message: 'Event deleted' });
  };

  addSeats = async (req: Request<EventIdParams>, res: Response): Promise<void> => {
    const { seats } = req.body as { seats: number };
    const event = await this.eventService.addSeats(req.params.id, seats);
    res.status(200).json({ event });
  };
}
