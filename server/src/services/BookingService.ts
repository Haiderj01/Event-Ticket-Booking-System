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
  bookings: Pick<
    BookingRepository,
    'create' | 'findByUser' | 'findById' | 'cancelIfConfirmed'
  >;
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
  canCancel: boolean;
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

function alreadyCancelledError(): AppError {
  return new AppError('ALREADY_CANCELLED', 'Booking is already cancelled', 409);
}

function eventStartedError(): AppError {
  return new AppError('EVENT_STARTED', 'Event has already started', 409);
}

function bookingNotFoundError(): AppError {
  return new AppError('NOT_FOUND', 'Booking not found', 404);
}

function toView(booking: BookingRecord, now: Date): BookingView {
  return {
    id: booking.id,
    event: booking.eventId,
    eventName: booking.eventName,
    eventDateTime: booking.eventDateTime,
    tickets: booking.tickets,
    totalPrice: booking.totalPrice,
    bookedAt: booking.bookedAt,
    status: booking.status,
    canCancel:
      booking.status === 'confirmed' &&
      booking.eventDateTime.getTime() > now.getTime(),
  };
}

/** Booking rules, including atomic seat reservation and price snapshots. */
export class BookingService {
  constructor(private readonly deps: BookingDependencies) {}

  /** Reserves seats atomically and stores the price at booking time. */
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
      return toView(await this.deps.bookings.create(data), now);
    } catch (error) {
      // Compensating action: give the seats back if the booking was not stored.
      await this.deps.events.releaseSeats(eventId, tickets).catch(() => undefined);
      throw error;
    }
  }

  /** The caller's bookings, newest first, each with a computed `canCancel`. */
  async listMine(userId: string): Promise<BookingView[]> {
    const now = this.deps.clock.now();
    const bookings = await this.deps.bookings.findByUser(userId);
    return bookings.map((booking) => toView(booking, now));
  }

  /**
   * Cancels a booking owned by the caller and returns its seats. The status
   * flip is a single conditional update, so parallel cancels restore seats once.
   */
  async cancel(userId: string, bookingId: string): Promise<BookingView> {
    const booking = await this.deps.bookings.findById(bookingId);

    if (!booking) {
      throw bookingNotFoundError();
    }

    if (booking.userId !== userId) {
      throw new AppError(
        'FORBIDDEN',
        'You do not have permission to cancel this booking',
        403,
      );
    }

    if (booking.status === 'cancelled') {
      throw alreadyCancelledError();
    }

    const now = this.deps.clock.now();

    if (booking.eventDateTime.getTime() <= now.getTime()) {
      throw eventStartedError();
    }

    const cancelled = await this.deps.bookings.cancelIfConfirmed(bookingId, now);

    if (!cancelled) {
      throw alreadyCancelledError();
    }

    await this.deps.events.releaseSeats(booking.eventId, booking.tickets);

    return toView(cancelled, now);
  }

  /** A failed reservation is explained with the most specific 404/409 reason. */
  private async explainUnavailable(eventId: string, now: Date): Promise<AppError> {
    const event = await this.deps.events.findById(eventId);

    if (!event) {
      return new AppError('NOT_FOUND', 'Event not found', 404);
    }

    if (event.dateTime.getTime() <= now.getTime()) {
      return eventStartedError();
    }

    return new AppError('INSUFFICIENT_SEATS', 'Not enough seats available', 409);
  }
}
