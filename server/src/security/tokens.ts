import jwt, { type SignOptions } from 'jsonwebtoken';

import { AppError } from '../errors/AppError';
import type { Role } from '../repositories/UserRepository';

export interface AccessTokenPayload {
  sub: string;
  role: Role;
}

export interface TokenSigner {
  sign(payload: AccessTokenPayload): string;
}

/**
 * The API validates JWT_SECRET at boot (`config/env.ts`); the fallback only
 * exists so the test suite runs without a real `.env`.
 */
function secret(): string {
  return process.env.JWT_SECRET ?? 'test-only-secret';
}

export const jwtTokenSigner: TokenSigner = {
  sign: (payload) =>
    jwt.sign(payload, secret(), {
      expiresIn: (process.env.JWT_EXPIRES_IN ?? '1d') as SignOptions['expiresIn'],
    }),
};

/** Verifies a bearer token, mapping any failure to 401 UNAUTHENTICATED. */
export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, secret());

    if (
      typeof decoded === 'string' ||
      typeof decoded.sub !== 'string' ||
      (decoded.role !== 'user' && decoded.role !== 'admin')
    ) {
      throw new Error('Malformed token payload');
    }

    return { sub: decoded.sub, role: decoded.role };
  } catch {
    throw new AppError('UNAUTHENTICATED', 'Invalid or expired token', 401);
  }
}
