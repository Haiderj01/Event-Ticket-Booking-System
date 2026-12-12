import request from 'supertest';

import { app } from '../../../src/app';
import { EventModel } from '../../../src/models/Event';
import {
  clearTestDatabase,
  connectTestDatabase,
  disconnectTestDatabase,
} from '../../helpers/db';
import { bearerFor, validEvent } from '../../helpers/events';

beforeAll(connectTestDatabase);
afterAll(disconnectTestDatabase);
beforeEach(clearTestDatabase);

const admin = bearerFor('admin');
const user = bearerFor('user');

async function createEvent(seatsAvailable = 10): Promise<string> {
  const response = await request(app)
    .post('/api/events')
    .set('Authorization', admin)
    .send(validEvent({ seatsAvailable }));

  return response.body.event.id as string;
}

function addSeats(eventId: string, seats: unknown, token: string | null = admin) {
  const call = request(app).post(`/api/events/${eventId}/add-seats`);
  if (token) call.set('Authorization', token);
  return call.send({ seats });
}

async function seatsOf(eventId: string): Promise<number> {
  const event = await EventModel.findById(eventId);
  return event?.seatsAvailable ?? -1;
}

describe('POST /api/events/:id/add-seats', () => {
  it('lets an admin increase the available seats', async () => {
    const id = await createEvent(10);

    const response = await addSeats(id, 50);

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({ id, seatsAvailable: 60 });
    expect(await seatsOf(id)).toBe(60);
  });

  it.each([0, -5, 1.5, '10', null])(
    'rejects invalid seat count %p with 400 and leaves seats unchanged',
    async (seats) => {
      const id = await createEvent(10);

      const response = await addSeats(id, seats);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('INVALID_SEAT_COUNT');
      expect(await seatsOf(id)).toBe(10);
    },
  );

  it('rejects non-admin (403), unauthenticated (401), unknown (404) and malformed ids (400)', async () => {
    const id = await createEvent(10);

    const nonAdmin = await addSeats(id, 5, user);
    const anonymous = await addSeats(id, 5, null);
    const unknown = await addSeats('507f1f77bcf86cd799439011', 5);
    const malformed = await addSeats('not-an-id', 5);

    expect(nonAdmin.status).toBe(403);
    expect(anonymous.status).toBe(401);
    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe('NOT_FOUND');
    expect(malformed.status).toBe(400);
    expect(malformed.body.error.code).toBe('VALIDATION_ERROR');
  });
});
