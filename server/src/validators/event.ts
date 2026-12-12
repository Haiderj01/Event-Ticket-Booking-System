import { z } from 'zod';

import { EVENT_CATEGORIES } from '../models/Event';

const eventFields = {
  code: z.string().trim().min(1, 'Code is required').max(50, 'Code is too long'),
  name: z.string().trim().min(1, 'Name is required').max(200, 'Name is too long'),
  venue: z.string().trim().min(1, 'Venue is required').max(200, 'Venue is too long'),
  category: z.enum(EVENT_CATEGORIES),
  dateTime: z.coerce.date({ invalid_type_error: 'A valid date is required' }),
  price: z.number().nonnegative('Price cannot be negative'),
  seatsAvailable: z
    .number()
    .int('Seats must be a whole number')
    .nonnegative('Seats cannot be negative'),
};

export const createEventSchema = z.object(eventFields);

export const updateEventSchema = z
  .object(eventFields)
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, {
    message: 'At least one field is required',
  });

export type CreateEventBody = z.infer<typeof createEventSchema>;
export type UpdateEventBody = z.infer<typeof updateEventSchema>;
