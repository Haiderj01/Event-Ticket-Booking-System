import type { CreateBookingInput, BookingRecord } from '../../src/repositories/BookingRepository';
import type { EventRecord } from '../../src/repositories/EventRepository';
import type { Clock } from '../../src/services/clock';
import { BookingService } from '../../src/services/BookingService';

const NOW = new Date('2029-12-01T12:00:00.000Z');
const EVENT_ID = '507f1f77bcf86cd799439011';
const USER_ID = '507f1f77bcf86cd799439012';

const clock: Clock = { now: () => NOW };

function makeEvent(overrides: Partial<EventRecord> = {}): EventRecord {
  return {
    id: EVENT_ID,
    code: 'E-1',
    name: 'Jazz Night',
    venue: 'Grand Hall',
    category: 'concert',
    dateTime: new Date('2030-01-01T18:30:00.000Z'),
    price: 49.99,
    seatsAvailable: 10,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function makeBooking(overrides: Partial<BookingRecord> = {}): BookingRecord {
  return {
    id: '507f1f77bcf86cd799439099',
    userId: USER_ID,
    eventId: EVENT_ID,
    eventName: 'Jazz Night',
    eventDateTime: new Date('2030-01-01T18:30:00.000Z'),
    tickets: 2,
    totalPrice: 99.98,
    bookedAt: NOW,
    status: 'confirmed',
    ...overrides,
  };
}

interface Fakes {
  service: BookingService;
  events: {
    findById: jest.Mock;
    reserveSeats: jest.Mock;
    releaseSeats: jest.Mock;
  };
  bookings: {
    create: jest.Mock;
    findByUser: jest.Mock;
    findById: jest.Mock;
    cancelIfConfirmed: jest.Mock;
  };
}

function buildService(): Fakes {
  const events = {
    findById: jest.fn(),
    reserveSeats: jest.fn(),
    releaseSeats: jest.fn().mockResolvedValue(undefined),
  };
  const bookings = {
    create: jest.fn(),
    findByUser: jest.fn(),
    findById: jest.fn(),
    cancelIfConfirmed: jest.fn(),
  };

  const service = new BookingService({
    events,
    bookings,
    clock,
  });

  return { service, events, bookings };
}

describe('BookingService.book', () => {
  it('creates a confirmed booking with the total price snapshot', async () => {
    const { service, events, bookings } = buildService();
    const reserved = makeEvent({ seatsAvailable: 8 });

    events.reserveSeats.mockResolvedValue(reserved);
    bookings.create.mockImplementation(async (input: CreateBookingInput) =>
      makeBooking({ tickets: input.tickets, totalPrice: input.totalPrice }),
    );

    const booking = await service.book({ userId: USER_ID, eventId: EVENT_ID, tickets: 2 });

    expect(events.reserveSeats).toHaveBeenCalledWith(EVENT_ID, 2, NOW);
    expect(bookings.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: USER_ID,
        eventId: EVENT_ID,
        eventName: 'Jazz Night',
        tickets: 2,
        totalPrice: 99.98,
        bookedAt: NOW,
      }),
    );
    expect(booking).toMatchObject({ tickets: 2, totalPrice: 99.98, status: 'confirmed' });
  });

  it.each([0, -1, 1.5, '2', null, undefined])(
    'rejects invalid ticket count %p without touching seats',
    async (tickets) => {
      const { service, events, bookings } = buildService();

      await expect(
        service.book({ userId: USER_ID, eventId: EVENT_ID, tickets: tickets as number }),
      ).rejects.toMatchObject({ code: 'INVALID_TICKET_COUNT', httpStatus: 400 });

      expect(events.reserveSeats).not.toHaveBeenCalled();
      expect(bookings.create).not.toHaveBeenCalled();
    },
  );

  it('rejects more tickets than seats with INSUFFICIENT_SEATS', async () => {
    const { service, events, bookings } = buildService();
    events.reserveSeats.mockResolvedValue(null);
    events.findById.mockResolvedValue(makeEvent({ seatsAvailable: 3 }));

    await expect(
      service.book({ userId: USER_ID, eventId: EVENT_ID, tickets: 4 }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_SEATS', httpStatus: 409 });

    expect(bookings.create).not.toHaveBeenCalled();
  });

  it('rejects a sold-out event with INSUFFICIENT_SEATS', async () => {
    const { service, events } = buildService();
    events.reserveSeats.mockResolvedValue(null);
    events.findById.mockResolvedValue(makeEvent({ seatsAvailable: 0 }));

    await expect(
      service.book({ userId: USER_ID, eventId: EVENT_ID, tickets: 1 }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_SEATS', httpStatus: 409 });
  });

  it('rejects booking an event that already started', async () => {
    const { service, events } = buildService();
    events.reserveSeats.mockResolvedValue(null);
    events.findById.mockResolvedValue(makeEvent({ dateTime: new Date(NOW.getTime() - 1000) }));

    await expect(
      service.book({ userId: USER_ID, eventId: EVENT_ID, tickets: 1 }),
    ).rejects.toMatchObject({ code: 'EVENT_STARTED', httpStatus: 409 });
  });

  it('rejects an unknown event with NOT_FOUND', async () => {
    const { service, events } = buildService();
    events.reserveSeats.mockResolvedValue(null);
    events.findById.mockResolvedValue(null);

    await expect(
      service.book({ userId: USER_ID, eventId: EVENT_ID, tickets: 1 }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', httpStatus: 404 });
  });

  it('restores the reserved seats when booking creation fails', async () => {
    const { service, events, bookings } = buildService();
    events.reserveSeats.mockResolvedValue(makeEvent({ seatsAvailable: 8 }));
    bookings.create.mockRejectedValue(new Error('database on fire'));

    await expect(
      service.book({ userId: USER_ID, eventId: EVENT_ID, tickets: 2 }),
    ).rejects.toThrow('database on fire');

    expect(events.releaseSeats).toHaveBeenCalledWith(EVENT_ID, 2);
  });
});
