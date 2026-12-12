import express, { type Express } from 'express';
import request from 'supertest';
import { z } from 'zod';

import { errorHandler } from '../../src/middleware/errorHandler';
import { validate } from '../../src/middleware/validate';

const createEventSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  price: z.number().nonnegative('Price cannot be negative'),
});

function buildApp(): Express {
  const app = express();
  app.use(express.json());
  app.post('/events', validate(createEventSchema), (req, res) => {
    res.status(200).json({ received: req.body });
  });
  app.use(errorHandler);
  return app;
}

describe('validate middleware', () => {
  it('returns 400 VALIDATION_ERROR with field details for a bad body', async () => {
    const response = await request(buildApp())
      .post('/events')
      .send({ name: '', price: -5 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: 'name' }),
        expect.objectContaining({ path: 'price' }),
      ]),
    );
  });

  it('passes a valid body through to the handler', async () => {
    const response = await request(buildApp())
      .post('/events')
      .send({ name: 'Jazz Night', price: 25 });

    expect(response.status).toBe(200);
    expect(response.body.received).toEqual({ name: 'Jazz Night', price: 25 });
  });
});
