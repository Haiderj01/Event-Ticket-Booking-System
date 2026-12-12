export type Role = 'user' | 'admin';

export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthSession {
  user: User;
  token: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface ErrorDetail {
  path: string;
  message: string;
}

export interface EventView {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  price: number;
  seatsAvailable: number;
  soldOut: boolean;
  started: boolean;
}

export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  price: number;
  seatsAvailable: number;
}

export type EventUpdate = Partial<EventInput>;

/** Raw string values coming from the filter form / URL query string. */
export interface SearchFilters {
  q?: string;
  venue?: string;
  category?: EventCategory | '';
  dateFrom?: string;
  dateTo?: string;
  minPrice?: string;
  maxPrice?: string;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface BookingView {
  id: string;
  event: string;
  eventName: string;
  eventDateTime: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  canCancel: boolean;
}
