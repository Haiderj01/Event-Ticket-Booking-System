import express, { type Express } from 'express';
import request from 'supertest';

import { errorHandler } from '../../src/middleware/errorHandler';
import { validateObjectId } from '../../src/middleware/validateObjectId';

function buildApp(): Express {
  const app = express();
  app.get('/events/:id', validateObjectId('id'), (req, res) => {
    res.status(200).json({ id: req.params.id });
  });
  app.use(errorHandler);
  return app;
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
    const id = '507f1f77bcf86cd799439011';

    const response = await request(buildApp()).get(`/events/${id}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ id });
  });
});
