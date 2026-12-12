import { Router } from 'express';

import type { BookingController } from '../controllers/BookingController';
import { authenticate } from '../middleware/authenticate';
import { validateObjectId } from '../middleware/validateObjectId';

export function createBookingRouter(controller: BookingController): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/me', controller.listMine);
  router.post('/:id/cancel', validateObjectId('id'), controller.cancel);

  return router;
}
