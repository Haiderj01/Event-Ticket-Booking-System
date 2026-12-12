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

const admin = bearerFor('admin');
const user = bearerFor('user');

interface CreatedEvent {
  id: string;
  seatsAvailable: number;
}

async function createEvent(overrides: Record<string, unknown> = {}): Promise<CreatedEvent> {
  const response = await request(app)
    .post('/api/events')
    .set('Authorization', admin)
    .send(validEvent(overrides));

  return response.body.event as CreatedEvent;
}

function book(eventId: string, tickets: unknown, token: string | null = user) {
  const call = request(app).post(`/api/events/${eventId}/book`);
  if (token) call.set('Authorization', token);
  return call.send({ tickets });
}

async function seatsOf(eventId: string): Promise<number> {
  const event = await EventModel.findById(eventId);
  return event?.seatsAvailable ?? -1;
}

describe('POST /api/events/:id/book', () => {
  it('creates a confirmed booking and decreases seats', async () => {
    const event = await createEvent({ price: 49.99, seatsAvailable: 10 });

    const response = await book(event.id, 2);

    expect(response.status).toBe(201);
    expect(response.body.booking).toMatchObject({
      event: event.id,
      eventName: 'Tech Conference',
      tickets: 2,
      totalPrice: 99.98,
      status: 'confirmed',
    });
    expect(response.body.booking.id).toEqual(expect.any(String));
    expect(await seatsOf(event.id)).toBe(8);
  });

  it('keeps the price snapshot when the event price later changes', async () => {
    const event = await createEvent({ price: 100, seatsAvailable: 10 });
    await book(event.id, 2);

    await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', admin)
      .send({ price: 500 });

    const stored = await BookingModel.findOne({ event: event.id });

    expect(stored?.totalPrice).toBe(200);
  });

  it.each([0, -1, 1.5, '2', null])(
    'rejects invalid ticket count %p with 400 and leaves seats unchanged',
    async (tickets) => {
      const event = await createEvent({ seatsAvailable: 10 });

      const response = await book(event.id, tickets);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('INVALID_TICKET_COUNT');
      expect(await seatsOf(event.id)).toBe(10);
    },
  );

  it('rejects more tickets than seats with 409 and leaves seats unchanged', async () => {
    const event = await createEvent({ seatsAvailable: 3 });

    const response = await book(event.id, 4);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('INSUFFICIENT_SEATS');
    expect(await seatsOf(event.id)).toBe(3);
  });

  it('allows booking exactly the remaining seats and marks the event sold out', async () => {
    const event = await createEvent({ seatsAvailable: 5 });

    const response = await book(event.id, 5);
    const list = await request(app).get('/api/events').set('Authorization', user);

    expect(response.status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
    expect(list.body.events[0]).toMatchObject({ soldOut: true, seatsAvailable: 0 });
  });

  it('rejects booking a sold-out event', async () => {
    const event = await createEvent({ seatsAvailable: 1 });
    await book(event.id, 1);

    const response = await book(event.id, 1);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('INSUFFICIENT_SEATS');
  });

  it('rejects a past event with 409 EVENT_STARTED and leaves seats unchanged', async () => {
    const event = await createEvent({ seatsAvailable: 10, dateTime: pastDate() });

    const response = await book(event.id, 1);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_STARTED');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns 404 for an unknown event and 400 for a malformed id', async () => {
    const unknown = await book('507f1f77bcf86cd799439011', 1);
    const malformed = await book('not-an-id', 1);

    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe('NOT_FOUND');
    expect(malformed.status).toBe(400);
    expect(malformed.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('requires authentication', async () => {
    const event = await createEvent({ seatsAvailable: 10 });

    const response = await book(event.id, 1, null);

    expect(response.status).toBe(401);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('never oversells under parallel bookings', async () => {
    const event = await createEvent({ seatsAvailable: 5, dateTime: futureDate() });

    const responses = await Promise.all(
      Array.from({ length: 10 }, () => book(event.id, 2)),
    );

    const created = responses.filter((response) => response.status === 201);
    const rejected = responses.filter((response) => response.status === 409);

    expect(created).toHaveLength(2);
    expect(rejected).toHaveLength(8);
    expect(await seatsOf(event.id)).toBe(1);
  });
});
