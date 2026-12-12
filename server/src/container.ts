import { AuthController } from './controllers/AuthController';
import { BookingController } from './controllers/BookingController';
import { EventController } from './controllers/EventController';
import { MongooseBookingRepository } from './repositories/BookingRepository';
import { MongooseEventRepository } from './repositories/EventRepository';
import { MongooseUserRepository } from './repositories/UserRepository';
import { createAuthRouter } from './routes/authRoutes';
import { createBookingRouter } from './routes/bookingRoutes';
import { createEventRouter } from './routes/eventRoutes';
import { bcryptHasher } from './security/password';
import { jwtTokenSigner } from './security/tokens';
import { AuthService } from './services/AuthService';
import { BookingService } from './services/BookingService';
import { systemClock } from './services/clock';
import { EventService } from './services/EventService';

/** Builds the auth router with its concrete dependencies. */
export function createAuthModule() {
  const userRepository = new MongooseUserRepository();
  const authService = new AuthService({
    users: userRepository,
    hasher: bcryptHasher,
    tokens: jwtTokenSigner,
  });
  const authController = new AuthController(authService);

  return createAuthRouter(authController);
}

/** Builds the events + booking router with its concrete dependencies. */
export function createEventModule() {
  const eventRepository = new MongooseEventRepository();
  const bookingRepository = new MongooseBookingRepository();

  const eventService = new EventService({
    events: eventRepository,
    clock: systemClock,
  });
  const bookingService = new BookingService({
    events: eventRepository,
    bookings: bookingRepository,
    clock: systemClock,
  });

  const eventController = new EventController(eventService);
  const bookingController = new BookingController(bookingService);

  return createEventRouter(eventController, bookingController);
}

/** Builds the bookings router with its concrete dependencies. */
export function createBookingModule() {
  const eventRepository = new MongooseEventRepository();
  const bookingRepository = new MongooseBookingRepository();

  const bookingService = new BookingService({
    events: eventRepository,
    bookings: bookingRepository,
    clock: systemClock,
  });
  const bookingController = new BookingController(bookingService);

  return createBookingRouter(bookingController);
}
