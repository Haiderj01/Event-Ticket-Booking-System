import type {
  BookingView,
  EventInput,
  EventUpdate,
  EventView,
  SearchFilters,
} from '../types';
import { apiClient } from './client';

export async function fetchUpcomingEvents(): Promise<EventView[]> {
  const { data } = await apiClient.get<{ events: EventView[] }>('/events');
  return data.events;
}

/** Converts raw form values into query params, dropping empty filters. */
function toSearchParams(filters: SearchFilters): Record<string, string> {
  const params: Record<string, string> = {};

  if (filters.q) params.q = filters.q;
  if (filters.venue) params.venue = filters.venue;
  if (filters.category) params.category = filters.category;
  if (filters.dateFrom) params.dateFrom = filters.dateFrom;
  if (filters.dateTo) params.dateTo = filters.dateTo;
  if (filters.minPrice) params.minPrice = filters.minPrice;
  if (filters.maxPrice) params.maxPrice = filters.maxPrice;

  return params;
}

export async function searchEvents(filters: SearchFilters): Promise<EventView[]> {
  const { data } = await apiClient.get<{ events: EventView[] }>('/events/search', {
    params: toSearchParams(filters),
  });
  return data.events;
}

export async function createEvent(input: EventInput): Promise<EventView> {
  const { data } = await apiClient.post<{ event: EventView }>('/events', input);
  return data.event;
}

export async function updateEvent(id: string, changes: EventUpdate): Promise<EventView> {
  const { data } = await apiClient.put<{ event: EventView }>(`/events/${id}`, changes);
  return data.event;
}

export async function deleteEvent(id: string): Promise<void> {
  await apiClient.delete(`/events/${id}`);
}

export async function addSeats(id: string, seats: number): Promise<EventView> {
  const { data } = await apiClient.post<{ event: EventView }>(
    `/events/${id}/add-seats`,
    { seats },
  );
  return data.event;
}

export async function bookEvent(id: string, tickets: number): Promise<BookingView> {
  const { data } = await apiClient.post<{ booking: BookingView }>(
    `/events/${id}/book`,
    { tickets },
  );
  return data.booking;
}
