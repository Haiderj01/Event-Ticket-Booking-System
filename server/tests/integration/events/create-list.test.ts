import request from 'supertest';

import { app } from '../../../src/app';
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

describe('POST /api/events', () => {
  it('lets an admin create an event and returns 201', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', admin)
      .send(validEvent());

    expect(response.status).toBe(201);
    expect(response.body.event).toMatchObject({
      code: 'CON-001',
      name: 'Tech Conference',
      venue: 'Grand Hall',
      category: 'conference',
      price: 100,
      seatsAvailable: 50,
      soldOut: false,
      started: false,
    });
    expect(response.body.event.id).toEqual(expect.any(String));
  });

  it('rejects unauthenticated (401) and non-admin (403) callers', async () => {
    const anonymous = await request(app).post('/api/events').send(validEvent());
    const nonAdmin = await request(app)
      .post('/api/events')
      .set('Authorization', user)
      .send(validEvent());

    expect(anonymous.status).toBe(401);
    expect(nonAdmin.status).toBe(403);
    expect(nonAdmin.body.error.code).toBe('FORBIDDEN');
  });

  it.each([
    ['negative price', { price: -1 }],
    ['fractional seats', { seatsAvailable: 1.5 }],
    ['invalid date', { dateTime: 'not-a-date' }],
    ['missing name', { name: '' }],
  ])('returns 400 VALIDATION_ERROR for %s', async (_label, overrides) => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', admin)
      .send(validEvent(overrides));

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a duplicate code with 409 DUPLICATE_EVENT_CODE', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', admin)
      .send(validEvent({ code: 'CON-001' }));

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', admin)
      .send(validEvent({ name: 'Another', code: 'CON-001' }));

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('DUPLICATE_EVENT_CODE');
  });

  it('normalises the code so trim/case variants collide', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', admin)
      .send(validEvent({ code: 'con-1' }));

    const stored = await request(app)
      .post('/api/events')
      .set('Authorization', admin)
      .send(validEvent({ code: '  CON-1  ', name: 'Clash' }));

    expect(stored.status).toBe(409);
    expect(stored.body.error.code).toBe('DUPLICATE_EVENT_CODE');
  });

  it('allows past-dated events (they are simply never listed as upcoming)', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', admin)
      .send(validEvent({ code: 'OLD-1', dateTime: pastDate() }));

    expect(response.status).toBe(201);
    expect(response.body.event.started).toBe(true);
  });
});

describe('GET /api/events', () => {
  it('requires authentication', async () => {
    const response = await request(app).get('/api/events');

    expect(response.status).toBe(401);
  });

  it('returns only upcoming events, sorted ascending by date', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', admin)
      .send(validEvent({ code: 'LATER', dateTime: futureDate(30) }));
    await request(app)
      .post('/api/events')
      .set('Authorization', admin)
      .send(validEvent({ code: 'SOON', dateTime: futureDate(2) }));
    await request(app)
      .post('/api/events')
      .set('Authorization', admin)
      .send(validEvent({ code: 'PAST', dateTime: pastDate() }));

    const response = await request(app).get('/api/events').set('Authorization', user);

    expect(response.status).toBe(200);
    expect(response.body.events.map((event: { code: string }) => event.code)).toEqual([
      'SOON',
      'LATER',
    ]);
  });
});
