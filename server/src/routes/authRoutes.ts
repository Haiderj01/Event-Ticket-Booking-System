import { Router } from 'express';

import type { AuthController } from '../controllers/AuthController';
import { validate } from '../middleware/validate';
import { loginSchema, registerSchema } from '../validators/auth';

export function createAuthRouter(controller: AuthController): Router {
  const router = Router();

  router.post('/register', validate(registerSchema), controller.register);
  router.post('/login', validate(loginSchema), controller.login);

  return router;
}
