import type { BookingView, EventView } from '../types';

export function makeEvent(overrides: Partial<EventView> = {}): EventView {
  return {
    id: 'e1',
    code: 'JAZZ-1',
    name: 'Jazz Night',
    venue: 'Grand Hall',
    category: 'concert',
    dateTime: '2030-01-01T18:30:00.000Z',
    price: 50,
    seatsAvailable: 10,
    soldOut: false,
    started: false,
    ...overrides,
  };
}

export function makeBooking(overrides: Partial<BookingView> = {}): BookingView {
  return {
    id: 'b1',
    event: 'e1',
    eventName: 'Jazz Night',
    eventDateTime: '2030-01-01T18:30:00.000Z',
    tickets: 2,
    totalPrice: 100,
    bookedAt: '2029-12-01T10:00:00.000Z',
    status: 'confirmed',
    canCancel: true,
    ...overrides,
  };
}
