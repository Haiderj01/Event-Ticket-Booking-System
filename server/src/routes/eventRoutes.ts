import { Router } from 'express';

import type { EventController } from '../controllers/EventController';
import { authenticate } from '../middleware/authenticate';
import { requireRole } from '../middleware/requireRole';
import { validate } from '../middleware/validate';
import { validateObjectId } from '../middleware/validateObjectId';
import { createEventSchema, updateEventSchema } from '../validators/event';
import { searchEventsQuerySchema } from '../validators/search';

export function createEventRouter(controller: EventController): Router {
  const router = Router();

  router.use(authenticate);

  router.post('/', requireRole('admin'), validate(createEventSchema), controller.create);
  router.get('/', controller.list);
  router.get(
    '/search',
    validate(searchEventsQuerySchema, 'query'),
    controller.search,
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
