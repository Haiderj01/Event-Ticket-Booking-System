import type { BookingView } from '../types';
import { apiClient } from './client';

export async function fetchMyBookings(): Promise<BookingView[]> {
  const { data } = await apiClient.get<{ bookings: BookingView[] }>('/bookings/me');
  return data.bookings;
}

export async function cancelBooking(id: string): Promise<BookingView> {
  const { data } = await apiClient.post<{ booking: BookingView }>(
    `/bookings/${id}/cancel`,
  );
  return data.booking;
}
