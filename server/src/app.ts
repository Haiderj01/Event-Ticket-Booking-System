import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';

import { errorHandler } from './middleware/errorHandler';
import { createAuthModule, createBookingModule, createEventModule } from './container';

/**
 * Builds the Express application without starting a listener.
 * Kept side-effect free so integration tests can import it directly.
 */
export function createApp(): Express {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
      credentials: true,
    }),
  );
  app.use(express.json());

  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthModule());
  app.use('/api/events', createEventModule());
  app.use('/api/bookings', createBookingModule());

  app.use(errorHandler);

  return app;
}

export const app = createApp();
