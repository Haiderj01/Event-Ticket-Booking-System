import { Router } from 'express';

import type { BookingController } from '../controllers/BookingController';
import type { EventController } from '../controllers/EventController';
import { authenticate } from '../middleware/authenticate';
import { requireRole } from '../middleware/requireRole';
import { validate } from '../middleware/validate';
import { validateObjectId } from '../middleware/validateObjectId';
import { validateTicketCount } from '../middleware/validateTicketCount';
import { createEventSchema, updateEventSchema } from '../validators/event';
import { searchEventsQuerySchema } from '../validators/search';

export function createEventRouter(
  controller: EventController,
  bookingController: BookingController,
): Router {
  const router = Router();

  router.use(authenticate);

  router.post('/', requireRole('admin'), validate(createEventSchema), controller.create);
  router.get('/', controller.list);
  router.get(
    '/search',
    validate(searchEventsQuerySchema, 'query'),
    controller.search,
  );
  router.post(
    '/:id/book',
    validateObjectId('id'),
    validateTicketCount,
    bookingController.book,
  );
  router.put(
    '/:id',
    requireRole('admin'),
    validateObjectId('id'),
    validate(updateEventSchema),
    controller.update,
  );
  router.delete('/:id', requireRole('admin'), validateObjectId('id'), controller.remove);

  return router;
}
