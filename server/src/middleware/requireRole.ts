import type { RequestHandler } from 'express';

import { AppError } from '../errors/AppError';
import type { Role } from '../repositories/UserRepository';

/**
 * Restricts a route to a single role. Must run after `authenticate`.
 */
export function requireRole(role: Role): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      next(new AppError('UNAUTHENTICATED', 'Authentication required', 401));
      return;
    }

    if (req.user.role !== role) {
      next(
        new AppError(
          'FORBIDDEN',
          'You do not have permission to perform this action',
          403,
        ),
      );
      return;
    }

    next();
  };
}
