import { AppError } from '../errors/AppError';
import type {
  BookingRecord,
  BookingRepository,
  CreateBookingInput,
} from '../repositories/BookingRepository';
import type { EventRepository } from '../repositories/EventRepository';
import type { Clock } from './clock';

/** Only the event operations booking needs (interface segregation). */
type BookingEvents = Pick<
  EventRepository,
  'findById' | 'reserveSeats' | 'releaseSeats'
>;

export interface BookingDependencies {
  events: BookingEvents;
  bookings: Pick<BookingRepository, 'create'>;
  clock: Clock;
}

export interface BookInput {
  userId: string;
  eventId: string;
  tickets: number;
}

export interface BookingView {
  id: string;
  event: string;
  eventName: string;
  eventDateTime: Date;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: 'confirmed' | 'cancelled';
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function invalidTicketCountError(): AppError {
  return new AppError(
    'INVALID_TICKET_COUNT',
    'Tickets must be a whole number of at least 1',
    400,
    [{ path: 'tickets', message: 'Tickets must be a whole number of at least 1' }],
  );
}

function toView(booking: BookingRecord): BookingView {
  return {
    id: booking.id,
    event: booking.eventId,
    eventName: booking.eventName,
    eventDateTime: booking.eventDateTime,
    tickets: booking.tickets,
    totalPrice: booking.totalPrice,
    bookedAt: booking.bookedAt,
    status: booking.status,
  };
}

/** Booking rules, including atomic seat reservation and price snapshots. */
export class BookingService {
  constructor(private readonly deps: BookingDependencies) {}

  async book({ userId, eventId, tickets }: BookInput): Promise<BookingView> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw invalidTicketCountError();
    }

    const now = this.deps.clock.now();
    const event = await this.deps.events.reserveSeats(eventId, tickets, now);

    if (!event) {
      throw await this.explainUnavailable(eventId, now);
    }

    const data: CreateBookingInput = {
      userId,
      eventId,
      eventName: event.name,
      eventDateTime: event.dateTime,
      tickets,
      totalPrice: roundMoney(event.price * tickets),
      bookedAt: now,
    };

    try {
      return toView(await this.deps.bookings.create(data));
    } catch (error) {
      // Compensating action: give the seats back if the booking was not stored.
      await this.deps.events.releaseSeats(eventId, tickets).catch(() => undefined);
      throw error;
    }
  }

  /** A failed reservation is explained with the most specific 404/409 reason. */
  private async explainUnavailable(eventId: string, now: Date): Promise<AppError> {
    const event = await this.deps.events.findById(eventId);

    if (!event) {
      return new AppError('NOT_FOUND', 'Event not found', 404);
    }

    if (event.dateTime.getTime() <= now.getTime()) {
      return new AppError('EVENT_STARTED', 'Event has already started', 409);
    }

    return new AppError('INSUFFICIENT_SEATS', 'Not enough seats available', 409);
  }
}
