import type { RequestHandler } from 'express';

import { AppError } from '../errors/AppError';
import { verifyAccessToken } from '../security/tokens';

const BEARER_PREFIX = 'Bearer ';

/**
 * Requires a valid `Authorization: Bearer <jwt>` header and exposes the
 * authenticated user as `req.user`.
 */
export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;

  if (!header?.startsWith(BEARER_PREFIX)) {
    next(new AppError('UNAUTHENTICATED', 'Authentication required', 401));
    return;
  }

  const token = header.slice(BEARER_PREFIX.length).trim();

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch (error) {
    next(error);
  }
};
