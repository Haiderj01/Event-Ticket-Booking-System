import { AuthController } from './controllers/AuthController';
import { EventController } from './controllers/EventController';
import { MongooseEventRepository } from './repositories/EventRepository';
import { MongooseUserRepository } from './repositories/UserRepository';
import { createAuthRouter } from './routes/authRoutes';
import { createEventRouter } from './routes/eventRoutes';
import { bcryptHasher } from './security/password';
import { jwtTokenSigner } from './security/tokens';
import { AuthService } from './services/AuthService';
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

/** Builds the events router with its concrete dependencies. */
export function createEventModule() {
  const eventRepository = new MongooseEventRepository();
  const eventService = new EventService({
    events: eventRepository,
    clock: systemClock,
  });
  const eventController = new EventController(eventService);

  return createEventRouter(eventController);
}
