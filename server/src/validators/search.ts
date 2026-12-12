import { z } from 'zod';

import { EVENT_CATEGORIES } from '../models/Event';

/** Treats blank query-string values (`?q=`) as if the filter was omitted. */
function emptyToUndefined(value: unknown): unknown {
  return typeof value === 'string' && value.trim() === '' ? undefined : value;
}

const optionalText = z.preprocess(
  emptyToUndefined,
  z.string().trim().min(1).optional(),
);

const optionalDate = z.preprocess(
  emptyToUndefined,
  z.coerce.date({ invalid_type_error: 'A valid date is required' }).optional(),
);

const optionalNumber = z.preprocess(
  emptyToUndefined,
  z.coerce.number().nonnegative('Must be zero or greater').optional(),
);

export const searchEventsQuerySchema = z
  .object({
    q: optionalText,
    venue: optionalText,
    category: z.preprocess(
      emptyToUndefined,
      z.enum(EVENT_CATEGORIES).optional(),
    ),
    dateFrom: optionalDate,
    dateTo: optionalDate,
    minPrice: optionalNumber,
    maxPrice: optionalNumber,
  })
  .superRefine((query, ctx) => {
    if (query.dateFrom && query.dateTo && query.dateFrom > query.dateTo) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dateFrom'],
        message: 'dateFrom must be on or before dateTo',
      });
    }

    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minPrice'],
        message: 'minPrice must be less than or equal to maxPrice',
      });
    }
  });

export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
