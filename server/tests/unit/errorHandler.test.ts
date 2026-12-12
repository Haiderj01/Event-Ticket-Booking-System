import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import request from 'supertest';
import { z } from 'zod';

import { AppError } from '../../src/errors/AppError';
import { errorHandler } from '../../src/middleware/errorHandler';

/** Builds a tiny app that throws on purpose so the handler can be exercised. */
function buildAppWith(thrown: unknown): Express {
  const app = express();
  app.get('/boom', () => {
    throw thrown;
  });
  app.use(errorHandler);
  return app;
}

describe('errorHandler', () => {
  it('formats an AppError as the standard error JSON', async () => {
    const error = new AppError(
      'DUPLICATE_EVENT_CODE',
      "Event code 'CON-001' already exists",
      409,
    );

    const response = await request(buildAppWith(error)).get('/boom');

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: {
        code: 'DUPLICATE_EVENT_CODE',
        message: "Event code 'CON-001' already exists",
        details: [],
      },
    });
  });

  it('hides unexpected error details behind a 500 INTERNAL_ERROR', async () => {
    const response = await request(buildAppWith(new Error('database on fire'))).get(
      '/boom',
    );

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong',
        details: [],
      },
    });
    expect(JSON.stringify(response.body)).not.toContain('database on fire');
  });

  it('formats a ZodError as 400 VALIDATION_ERROR with field details', async () => {
    const parsed = z
      .object({ name: z.string().min(1, 'Name is required') })
      .safeParse({ name: '' });

    const response = await request(buildAppWith(parsed.error)).get('/boom');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual([
      expect.objectContaining({ path: 'name', message: 'Name is required' }),
    ]);
  });

  it('defers to Express when the response has already started', () => {
    const error = new Error('late failure');
    const next = jest.fn() as jest.MockedFunction<NextFunction>;
    const res = { headersSent: true } as Response;

    errorHandler(error, {} as Request, res, next);

    expect(next).toHaveBeenCalledWith(error);
  });
});
