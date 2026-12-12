import { AppError } from '../errors/AppError';
import type {
  CreateEventInput,
  EventRecord,
  EventRepository,
  EventSearchFilters,
  UpdateEventInput,
} from '../repositories/EventRepository';
import { isDuplicateKeyError } from '../utils/isDuplicateKeyError';
import type { Clock } from './clock';

export interface EventView extends EventRecord {
  soldOut: boolean;
  started: boolean;
}

/** Dependencies for {@link EventService}. */
export interface EventServiceDependencies {
  events: EventRepository;
  clock: Clock;
}

function normaliseCode(code: string): string {
  return code.trim().toUpperCase();
}

function duplicateCodeError(code: string): AppError {
  return new AppError(
    'DUPLICATE_EVENT_CODE',
    `Event code '${code}' already exists`,
    409,
  );
}

function notFoundError(): AppError {
  return new AppError('NOT_FOUND', 'Event not found', 404);
}

/** Event business rules: unique codes, upcoming listing and admin edits. */
export class EventService {
  constructor(private readonly deps: EventServiceDependencies) {}

  /** Creates an event, normalising the code and rejecting duplicates. */
  async create(input: CreateEventInput): Promise<EventView> {
    const code = normaliseCode(input.code);

    if (await this.deps.events.findByCode(code)) {
      throw duplicateCodeError(code);
    }

    try {
      const event = await this.deps.events.create({ ...input, code });
      return this.present(event);
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw duplicateCodeError(code);
      }
      throw error;
    }
  }

  /** Upcoming events only, ascending by start time. */
  async listUpcoming(): Promise<EventView[]> {
    const events = await this.deps.events.listUpcoming(this.deps.clock.now());
    return events.map((event) => this.present(event));
  }

  /** Filtered search; not restricted to upcoming events. */
  async search(filters: EventSearchFilters): Promise<EventView[]> {
    const events = await this.deps.events.search(filters);
    return events.map((event) => this.present(event));
  }

  /** Applies a partial admin edit, keeping event codes unique. */
  async update(id: string, input: UpdateEventInput): Promise<EventView> {
    if (!(await this.deps.events.findById(id))) {
      throw notFoundError();
    }

    const changes: UpdateEventInput = { ...input };

    if (input.code !== undefined) {
      const code = normaliseCode(input.code);
      const clash = await this.deps.events.findByCode(code);

      if (clash && clash.id !== id) {
        throw duplicateCodeError(code);
      }

      changes.code = code;
    }

    try {
      const updated = await this.deps.events.update(id, changes);
      if (!updated) {
        throw notFoundError();
      }
      return this.present(updated);
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw duplicateCodeError(changes.code ?? '');
      }
      throw error;
    }
  }

  /** Deletes an event, returning 404 semantics when it does not exist. */
  async remove(id: string): Promise<void> {
    if (!(await this.deps.events.delete(id))) {
      throw notFoundError();
    }
  }

  /** Admin action: increases the seat pool via a single atomic increment. */
  async addSeats(id: string, seats: number): Promise<EventView> {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new AppError(
        'INVALID_SEAT_COUNT',
        'Seats must be a whole number of at least 1',
        400,
        [{ path: 'seats', message: 'Seats must be a whole number of at least 1' }],
      );
    }

    const event = await this.deps.events.addSeats(id, seats);

    if (!event) {
      throw notFoundError();
    }

    return this.present(event);
  }

  /** Adds the server-computed flags the frontend uses for button state. */
  private present(event: EventRecord): EventView {
    return {
      ...event,
      soldOut: event.seatsAvailable === 0,
      started: event.dateTime.getTime() <= this.deps.clock.now().getTime(),
    };
  }
}
