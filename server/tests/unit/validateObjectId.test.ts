import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import request from 'supertest';

import { errorHandler } from '../../src/middleware/errorHandler';
import { validateObjectId } from '../../src/middleware/validateObjectId';

const VALID_ID = '507f1f77bcf86cd799439011';

function buildApp(): Express {
  const app = express();
  app.get('/events/:id', validateObjectId('id'), (req, res) => {
    res.status(200).json({ id: req.params.id });
  });
  app.use(errorHandler);
  return app;
}

/** Invokes the middleware directly to cover branches HTTP routing cannot. */
function run(params: Record<string, unknown>, paramName?: string) {
  const req = { params } as unknown as Request;
  const next = jest.fn() as jest.MockedFunction<NextFunction>;

  validateObjectId(paramName)(req, {} as Response, next);

  return next;
}

describe('validateObjectId middleware', () => {
  it('rejects a malformed id with 400 VALIDATION_ERROR', async () => {
    const response = await request(buildApp()).get('/events/not-an-id');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid id',
        details: [{ path: 'id', message: 'Invalid id' }],
      },
    });
  });

  it('lets a valid ObjectId through', async () => {
    const response = await request(buildApp()).get(`/events/${VALID_ID}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ id: VALID_ID });
  });

  it('passes a valid ObjectId through the middleware directly', () => {
    const next = run({ id: VALID_ID });

    expect(next).toHaveBeenCalledWith();
  });

  it('rejects a missing param and honours a custom param name', () => {
    const next = run({}, 'eventId');

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'VALIDATION_ERROR',
        details: [{ path: 'eventId', message: 'Invalid eventId' }],
      }),
    );
  });
});
