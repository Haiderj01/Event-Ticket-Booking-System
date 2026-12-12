import type { EventRecord } from '../../src/repositories/EventRepository';
import type { Clock } from '../../src/services/clock';
import { EventService } from '../../src/services/EventService';

const NOW = new Date('2029-06-01T12:00:00.000Z');
const EVENT_ID = '507f1f77bcf86cd799439011';

const clock: Clock = { now: () => NOW };

function makeEvent(overrides: Partial<EventRecord> = {}): EventRecord {
  return {
    id: EVENT_ID,
    code: 'JAZZ-1',
    name: 'Jazz Night',
    venue: 'Grand Hall',
    category: 'concert',
    dateTime: new Date('2030-01-01T18:30:00.000Z'),
    price: 50,
    seatsAvailable: 10,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function buildService() {
  const events = {
    create: jest.fn(),
    findByCode: jest.fn(),
    findById: jest.fn(),
    listUpcoming: jest.fn(),
    search: jest.fn(),
    reserveSeats: jest.fn(),
    releaseSeats: jest.fn(),
    addSeats: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  return { service: new EventService({ events, clock }), events };
}

const newEvent = {
  code: 'jazz-1',
  name: 'Jazz Night',
  venue: 'Grand Hall',
  category: 'concert' as const,
  dateTime: new Date('2030-01-01T18:30:00.000Z'),
  price: 50,
  seatsAvailable: 10,
};

describe('EventService.create', () => {
  it('normalises the code before storing', async () => {
    const { service, events } = buildService();
    events.create.mockResolvedValue(makeEvent());

    await service.create(newEvent);

    expect(events.create).toHaveBeenCalledWith(expect.objectContaining({ code: 'JAZZ-1' }));
  });

  it('maps a duplicate-key race to DUPLICATE_EVENT_CODE', async () => {
    const { service, events } = buildService();
    events.create.mockRejectedValue({ code: 11000 });

    await expect(service.create(newEvent)).rejects.toMatchObject({
      code: 'DUPLICATE_EVENT_CODE',
      httpStatus: 409,
    });
  });

  it('rethrows unexpected storage errors unchanged', async () => {
    const { service, events } = buildService();
    const failure = new Error('database on fire');
    events.create.mockRejectedValue(failure);

    await expect(service.create(newEvent)).rejects.toBe(failure);
  });
});

describe('EventService.update', () => {
  it('returns NOT_FOUND when the event disappears between check and write', async () => {
    const { service, events } = buildService();
    events.findById.mockResolvedValue(makeEvent());
    events.update.mockResolvedValue(null);

    await expect(service.update(EVENT_ID, { name: 'Renamed' })).rejects.toMatchObject({
      code: 'NOT_FOUND',
      httpStatus: 404,
    });
  });

  it('maps a duplicate-key race on the code to DUPLICATE_EVENT_CODE', async () => {
    const { service, events } = buildService();
    events.findById.mockResolvedValue(makeEvent());
    events.update.mockRejectedValue({ code: 11000 });

    await expect(
      service.update(EVENT_ID, { code: 'taken-1' }),
    ).rejects.toMatchObject({ code: 'DUPLICATE_EVENT_CODE', httpStatus: 409 });
  });

  it('rethrows unexpected storage errors unchanged', async () => {
    const { service, events } = buildService();
    const failure = new Error('database on fire');
    events.findById.mockResolvedValue(makeEvent());
    events.update.mockRejectedValue(failure);

    await expect(service.update(EVENT_ID, { name: 'X' })).rejects.toBe(failure);
  });
});

describe('EventService.addSeats', () => {
  it.each([0, -1, 1.5, Number.NaN])(
    'rejects invalid seat count %p without touching the repository',
    async (seats) => {
      const { service, events } = buildService();

      await expect(service.addSeats(EVENT_ID, seats)).rejects.toMatchObject({
        code: 'INVALID_SEAT_COUNT',
        httpStatus: 400,
      });

      expect(events.addSeats).not.toHaveBeenCalled();
    },
  );

  it('returns NOT_FOUND when the event does not exist', async () => {
    const { service, events } = buildService();
    events.addSeats.mockResolvedValue(null);

    await expect(service.addSeats(EVENT_ID, 5)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      httpStatus: 404,
    });
  });
});

describe('EventService views', () => {
  it('flags sold-out and started events from the injected clock', async () => {
    const { service, events } = buildService();
    events.search.mockResolvedValue([
      makeEvent({ code: 'PAST', dateTime: new Date('2029-05-01T00:00:00.000Z') }),
      makeEvent({ code: 'SOLD-OUT', seatsAvailable: 0 }),
      makeEvent({ code: 'OPEN' }),
    ]);

    const views = await service.search({});

    expect(views.map((view) => [view.soldOut, view.started])).toEqual([
      [false, true],
      [true, false],
      [false, false],
    ]);
  });
});
