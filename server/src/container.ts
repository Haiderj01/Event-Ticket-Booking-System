import { AuthController } from './controllers/AuthController';
import { MongooseUserRepository } from './repositories/UserRepository';
import { createAuthRouter } from './routes/authRoutes';
import { bcryptHasher } from './security/password';
import { jwtTokenSigner } from './security/tokens';
import { AuthService } from './services/AuthService';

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
