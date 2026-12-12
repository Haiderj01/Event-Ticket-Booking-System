import type { RequestHandler } from 'express';
import mongoose from 'mongoose';

import { AppError } from '../errors/AppError';

/**
 * Rejects route params that are not valid MongoDB ObjectIds with
 * a 400 `VALIDATION_ERROR` before any database lookup happens.
 */
export function validateObjectId(paramName = 'id'): RequestHandler {
  return (req, _res, next) => {
    const value = req.params[paramName];

    if (typeof value !== 'string' || !mongoose.isValidObjectId(value)) {
      next(
        new AppError('VALIDATION_ERROR', `Invalid ${paramName}`, 400, [
          { path: paramName, message: `Invalid ${paramName}` },
        ]),
      );
      return;
    }

    next();
  };
}
