import type { BookingDocument } from '../models/Booking';
import { BookingModel } from '../models/Booking';

export type BookingStatus = 'confirmed' | 'cancelled';

/** Persistence-agnostic representation of a booking. */
export interface BookingRecord {
  id: string;
  userId: string;
  eventId: string;
  eventName: string;
  eventDateTime: Date;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
  cancelledAt?: Date;
}

export interface CreateBookingInput {
  userId: string;
  eventId: string;
  eventName: string;
  eventDateTime: Date;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
}

/** Data-access contract for bookings. */
export interface BookingRepository {
  create(input: CreateBookingInput): Promise<BookingRecord>;
}

function toRecord(booking: BookingDocument): BookingRecord {
  return {
    id: booking._id.toString(),
    userId: booking.user.toString(),
    eventId: booking.event.toString(),
    eventName: booking.eventName,
    eventDateTime: booking.eventDateTime,
    tickets: booking.tickets,
    totalPrice: booking.totalPrice,
    bookedAt: booking.bookedAt,
    status: booking.status as BookingStatus,
    cancelledAt: booking.cancelledAt ?? undefined,
  };
}

/** Mongoose implementation of {@link BookingRepository}. */
export class MongooseBookingRepository implements BookingRepository {
  async create(input: CreateBookingInput): Promise<BookingRecord> {
    const booking = await BookingModel.create({
      user: input.userId,
      event: input.eventId,
      eventName: input.eventName,
      eventDateTime: input.eventDateTime,
      tickets: input.tickets,
      totalPrice: input.totalPrice,
      bookedAt: input.bookedAt,
      status: 'confirmed',
    });

    return toRecord(booking);
  }
}
