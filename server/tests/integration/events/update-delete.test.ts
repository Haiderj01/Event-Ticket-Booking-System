import request from 'supertest';

import { app } from '../../../src/app';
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

async function createEvent(overrides = {}): Promise<string> {
  const response = await request(app)
    .post('/api/events')
    .set('Authorization', admin)
    .send(validEvent(overrides));

  return response.body.event.id as string;
}

describe('PUT /api/events/:id', () => {
  it('updates only the supplied fields', async () => {
    const id = await createEvent({ code: 'UPD-1' });

    const response = await request(app)
      .put(`/api/events/${id}`)
      .set('Authorization', admin)
      .send({ name: 'Renamed Event', price: 150 });

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({
      id,
      code: 'UPD-1',
      name: 'Renamed Event',
      price: 150,
      venue: 'Grand Hall',
    });
  });

  it('returns 404 NOT_FOUND for an unknown id and 400 for a malformed id', async () => {
    const unknown = await request(app)
      .put('/api/events/507f1f77bcf86cd799439011')
      .set('Authorization', admin)
      .send({ name: 'Ghost' });
    const malformed = await request(app)
      .put('/api/events/not-an-id')
      .set('Authorization', admin)
      .send({ name: 'Ghost' });

    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe('NOT_FOUND');
    expect(malformed.status).toBe(400);
    expect(malformed.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects taking another event code but allows keeping its own', async () => {
    await createEvent({ code: 'TAKEN-1' });
    const id = await createEvent({ code: 'MINE-1' });

    const clash = await request(app)
      .put(`/api/events/${id}`)
      .set('Authorization', admin)
      .send({ code: 'TAKEN-1' });
    const keepOwn = await request(app)
      .put(`/api/events/${id}`)
      .set('Authorization', admin)
      .send({ code: 'mine-1' });

    expect(clash.status).toBe(409);
    expect(clash.body.error.code).toBe('DUPLICATE_EVENT_CODE');
    expect(keepOwn.status).toBe(200);
  });

  it('rejects unauthenticated and non-admin callers', async () => {
    const id = await createEvent({ code: 'GUARD-1' });

    const anonymous = await request(app).put(`/api/events/${id}`).send({ name: 'X' });
    const nonAdmin = await request(app)
      .put(`/api/events/${id}`)
      .set('Authorization', user)
      .send({ name: 'X' });

    expect(anonymous.status).toBe(401);
    expect(nonAdmin.status).toBe(403);
  });
});

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event', async () => {
    const id = await createEvent({ code: 'DEL-1' });

    const response = await request(app)
      .delete(`/api/events/${id}`)
      .set('Authorization', admin);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: 'Event deleted' });

    const list = await request(app).get('/api/events').set('Authorization', user);
    expect(list.body.events).toHaveLength(0);
  });

  it('returns 404 for an unknown id and 403 for a non-admin', async () => {
    const id = await createEvent({ code: 'DEL-2' });

    const unknown = await request(app)
      .delete('/api/events/507f1f77bcf86cd799439011')
      .set('Authorization', admin);
    const nonAdmin = await request(app)
      .delete(`/api/events/${id}`)
      .set('Authorization', user);

    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe('NOT_FOUND');
    expect(nonAdmin.status).toBe(403);
  });
});
