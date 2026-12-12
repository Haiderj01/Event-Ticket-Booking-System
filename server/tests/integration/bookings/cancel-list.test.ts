import request from 'supertest';

import { app } from '../../../src/app';
import { BookingModel } from '../../../src/models/Booking';
import { EventModel } from '../../../src/models/Event';
import {
  clearTestDatabase,
  connectTestDatabase,
  disconnectTestDatabase,
} from '../../helpers/db';
import { bearerFor, futureDate, pastDate, validEvent } from '../../helpers/events';

beforeAll(connectTestDatabase);
afterAll(disconnectTestDatabase);
beforeEach(clearTestDatabase);

const USER_A = '507f1f77bcf86cd7994390aa';
const USER_B = '507f1f77bcf86cd7994390bb';
const userA = bearerFor('user', USER_A);
const userB = bearerFor('user', USER_B);
const admin = bearerFor('admin');

async function createEvent(overrides: Record<string, unknown> = {}): Promise<{
  id: string;
  seatsAvailable: number;
}> {
  const response = await request(app)
    .post('/api/events')
    .set('Authorization', admin)
    .send(validEvent(overrides));

  return response.body.event;
}

function book(eventId: string, tickets: number, token = userA) {
  return request(app)
    .post(`/api/events/${eventId}/book`)
    .set('Authorization', token)
    .send({ tickets });
}

interface InsertBookingOptions {
  userId: string;
  eventId: string;
  tickets?: number;
  bookedAt?: Date;
  eventDateTime?: Date;
  status?: 'confirmed' | 'cancelled';
}

async function insertBooking(options: InsertBookingOptions) {
  return BookingModel.create({
    user: options.userId,
    event: options.eventId,
    eventName: 'Tech Conference',
    eventDateTime: options.eventDateTime ?? new Date(futureDate()),
    tickets: options.tickets ?? 1,
    totalPrice: 100,
    bookedAt: options.bookedAt ?? new Date(),
    status: options.status ?? 'confirmed',
  });
}

async function seatsOf(eventId: string): Promise<number> {
  const event = await EventModel.findById(eventId);
  return event?.seatsAvailable ?? -1;
}

function cancel(bookingId: string, token = userA) {
  return request(app)
    .post(`/api/bookings/${bookingId}/cancel`)
    .set('Authorization', token);
}

describe('GET /api/bookings/me', () => {
  it("returns only the caller's bookings, newest first, with canCancel", async () => {
    const event = await createEvent({ seatsAvailable: 50 });
    const now = Date.now();

    const earlier = await insertBooking({
      userId: USER_A,
      eventId: event.id,
      bookedAt: new Date(now - 3 * 60 * 60 * 1000),
    });
    const later = await insertBooking({
      userId: USER_A,
      eventId: event.id,
      bookedAt: new Date(now - 60 * 60 * 1000),
    });
    const cancelled = await insertBooking({
      userId: USER_A,
      eventId: event.id,
      bookedAt: new Date(now),
      status: 'cancelled',
    });
    await insertBooking({ userId: USER_B, eventId: event.id });

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', userA);

    expect(response.status).toBe(200);
    expect(response.body.bookings.map((b: { id: string }) => b.id)).toEqual([
      cancelled.id,
      later.id,
      earlier.id,
    ]);
    expect(response.body.bookings.map((b: { canCancel: boolean }) => b.canCancel)).toEqual([
      false,
      true,
      true,
    ]);
  });

  it('sets canCancel to false for events that already started', async () => {
    const event = await createEvent({ seatsAvailable: 50, dateTime: pastDate() });
    await insertBooking({
      userId: USER_A,
      eventId: event.id,
      eventDateTime: new Date(pastDate()),
    });

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', userA);

    expect(response.body.bookings[0].canCancel).toBe(false);
  });

  it('requires authentication', async () => {
    const response = await request(app).get('/api/bookings/me');
    expect(response.status).toBe(401);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  it('lets the owner cancel and restores the seats', async () => {
    const event = await createEvent({ seatsAvailable: 10 });
    const booking = await book(event.id, 3);

    const response = await cancel(booking.body.booking.id);

    expect(response.status).toBe(200);
    expect(response.body.booking).toMatchObject({ status: 'cancelled', canCancel: false });
    expect(await seatsOf(event.id)).toBe(10);
  });

  it("returns 403 when someone else tries to cancel and changes nothing", async () => {
    const event = await createEvent({ seatsAvailable: 10 });
    const booking = await book(event.id, 3);

    const response = await cancel(booking.body.booking.id, userB);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
    expect(await seatsOf(event.id)).toBe(7);

    const stored = await BookingModel.findById(booking.body.booking.id);
    expect(stored?.status).toBe('confirmed');
  });

  it('rejects cancelling twice with 409 and does not restore seats twice', async () => {
    const event = await createEvent({ seatsAvailable: 10 });
    const booking = await book(event.id, 3);
    await cancel(booking.body.booking.id);

    const second = await cancel(booking.body.booking.id);

    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('ALREADY_CANCELLED');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('rejects cancelling after the event started with 409', async () => {
    const event = await createEvent({ seatsAvailable: 10, dateTime: pastDate() });
    const booking = await insertBooking({
      userId: USER_A,
      eventId: event.id,
      eventDateTime: new Date(pastDate()),
    });

    const response = await cancel(booking.id);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_STARTED');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns 404 for an unknown booking and 400 for a malformed id', async () => {
    const unknown = await cancel('507f1f77bcf86cd799439011');
    const malformed = await cancel('not-an-id');

    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe('NOT_FOUND');
    expect(malformed.status).toBe(400);
    expect(malformed.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('restores seats only once when cancelled twice in parallel', async () => {
    const event = await createEvent({ seatsAvailable: 10 });
    const booking = await book(event.id, 3);

    const responses = await Promise.all([
      cancel(booking.body.booking.id),
      cancel(booking.body.booking.id),
    ]);

    const statuses = responses.map((response) => response.status).sort();

    expect(statuses).toEqual([200, 409]);
    expect(await seatsOf(event.id)).toBe(10);
  });
});
