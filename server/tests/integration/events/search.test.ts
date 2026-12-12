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

async function createEvent(overrides: Record<string, unknown>): Promise<void> {
  const response = await request(app)
    .post('/api/events')
    .set('Authorization', admin)
    .send(validEvent(overrides));

  expect(response.status).toBe(201);
}

function search(query: string) {
  return request(app).get(`/api/events/search?${query}`).set('Authorization', user);
}

describe('GET /api/events/search', () => {
  it('matches name partially and case-insensitively', async () => {
    await createEvent({ code: 'JAZZ', name: 'Jazz Night' });
    await createEvent({ code: 'ROCK', name: 'Rock Concert' });

    const response = await search('q=jazz');

    expect(response.status).toBe(200);
    expect(response.body.events.map((event: { code: string }) => event.code)).toEqual([
      'JAZZ',
    ]);
  });

  it('matches venue case-insensitively', async () => {
    await createEvent({ code: 'V1', venue: 'Grand Hall' });
    await createEvent({ code: 'V2', venue: 'City Arena' });

    const response = await search('venue=arena');

    expect(response.body.events.map((event: { code: string }) => event.code)).toEqual([
      'V2',
    ]);
  });

  it('filters by category', async () => {
    await createEvent({ code: 'C1', category: 'concert' });
    await createEvent({ code: 'S1', category: 'sports' });

    const response = await search('category=concert');

    expect(response.body.events.map((event: { code: string }) => event.code)).toEqual([
      'C1',
    ]);
  });

  it('filters by date range: from only, to only and both', async () => {
    await createEvent({ code: 'D2', dateTime: futureDate(2) });
    await createEvent({ code: 'D10', dateTime: futureDate(10) });

    const from = await search(`dateFrom=${futureDate(5)}`);
    const to = await search(`dateTo=${futureDate(5)}`);
    const both = await search(`dateFrom=${futureDate(1)}&dateTo=${futureDate(5)}`);

    expect(from.body.events.map((e: { code: string }) => e.code)).toEqual(['D10']);
    expect(to.body.events.map((e: { code: string }) => e.code)).toEqual(['D2']);
    expect(both.body.events.map((e: { code: string }) => e.code)).toEqual(['D2']);
  });

  it('filters by price range: min only, max only and both', async () => {
    await createEvent({ code: 'P50', price: 50 });
    await createEvent({ code: 'P100', price: 100 });
    await createEvent({ code: 'P150', price: 150 });

    const min = await search('minPrice=80');
    const max = await search('maxPrice=80');
    const both = await search('minPrice=60&maxPrice=120');

    expect(min.body.events.map((e: { code: string }) => e.code)).toEqual(['P100', 'P150']);
    expect(max.body.events.map((e: { code: string }) => e.code)).toEqual(['P50']);
    expect(both.body.events.map((e: { code: string }) => e.code)).toEqual(['P100']);
  });

  it('combines filters with AND', async () => {
    await createEvent({ code: 'MATCH', name: 'Jazz Night', category: 'concert', price: 100 });
    await createEvent({ code: 'WRONG-CAT', name: 'Jazz Night', category: 'theatre', price: 100 });
    await createEvent({ code: 'WRONG-PRICE', name: 'Jazz Night', category: 'concert', price: 500 });

    const response = await search('q=jazz&category=concert&maxPrice=200');

    expect(response.body.events.map((e: { code: string }) => e.code)).toEqual(['MATCH']);
  });

  it('rejects invalid ranges with 400 VALIDATION_ERROR', async () => {
    const badDates = await search(
      `dateFrom=${futureDate(10)}&dateTo=${futureDate(1)}`,
    );
    const badPrices = await search('minPrice=100&maxPrice=10');

    expect(badDates.status).toBe(400);
    expect(badDates.body.error.code).toBe('VALIDATION_ERROR');
    expect(badPrices.status).toBe(400);
    expect(badPrices.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('escapes regex characters instead of treating input as a pattern', async () => {
    await createEvent({ code: 'CPP', name: 'C++ Workshop' });
    await createEvent({ code: 'PLAIN', name: 'Plain Talk' });

    const wildcard = await search(`q=${encodeURIComponent('.*')}`);
    const literal = await search(`q=${encodeURIComponent('C++')}`);
    const broken = await search(`q=${encodeURIComponent('(')}`);

    expect(wildcard.status).toBe(200);
    expect(wildcard.body.events).toEqual([]);
    expect(literal.body.events.map((e: { code: string }) => e.code)).toEqual(['CPP']);
    expect(broken.status).toBe(200);
    expect(broken.body.events).toEqual([]);
  });

  it('is not restricted to upcoming events and flags started ones', async () => {
    await createEvent({ code: 'PAST', name: 'Past Show', dateTime: pastDate() });
    await createEvent({ code: 'FUTURE', name: 'Future Show', dateTime: futureDate() });

    const response = await search('q=show');

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(2);
    expect(response.body.events[0].started).toBe(true);
    expect(response.body.events[1].started).toBe(false);
  });
});
