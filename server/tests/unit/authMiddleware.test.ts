import express, { type Express } from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';

import { errorHandler } from '../../src/middleware/errorHandler';
import { authenticate } from '../../src/middleware/authenticate';
import { requireRole } from '../../src/middleware/requireRole';

/** Mirrors the fallback secret used by `security/tokens.ts` in tests. */
const TEST_SECRET = 'test-only-secret';
const USER_ID = '507f1f77bcf86cd799439011';

function tokenFor(role: 'user' | 'admin', expiresIn?: number): string {
  const options = expiresIn === undefined ? {} : { expiresIn };
  return jwt.sign({ sub: USER_ID, role }, TEST_SECRET, options);
}

function buildApp(): Express {
  const app = express();
  app.get('/protected', authenticate, (req, res) => {
    res.status(200).json({ user: req.user });
  });
  app.get('/admin-only', authenticate, requireRole('admin'), (_req, res) => {
    res.status(200).json({ ok: true });
  });
  app.get('/role-only', requireRole('admin'), (_req, res) => {
    res.status(200).json({ ok: true });
  });
  app.use(errorHandler);
  return app;
}

describe('authenticate middleware', () => {
  it('rejects a missing token with 401 UNAUTHENTICATED', async () => {
    const response = await request(buildApp()).get('/protected');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('rejects a malformed token with 401 UNAUTHENTICATED', async () => {
    const response = await request(buildApp())
      .get('/protected')
      .set('Authorization', 'Bearer not-a-jwt');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('rejects an expired token with 401 UNAUTHENTICATED', async () => {
    const response = await request(buildApp())
      .get('/protected')
      .set('Authorization', `Bearer ${tokenFor('user', -10)}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('attaches the user to the request for a valid token', async () => {
    const response = await request(buildApp())
      .get('/protected')
      .set('Authorization', `Bearer ${tokenFor('user')}`);

    expect(response.status).toBe(200);
    expect(response.body.user).toEqual({ id: USER_ID, role: 'user' });
  });

  it('rejects a token with an unknown role claim', async () => {
    const forged = jwt.sign({ sub: USER_ID, role: 'root' }, TEST_SECRET);

    const response = await request(buildApp())
      .get('/protected')
      .set('Authorization', `Bearer ${forged}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });
});

describe('requireRole middleware', () => {
  it('rejects a non-admin with 403 FORBIDDEN', async () => {
    const response = await request(buildApp())
      .get('/admin-only')
      .set('Authorization', `Bearer ${tokenFor('user')}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('lets an admin through', async () => {
    const response = await request(buildApp())
      .get('/admin-only')
      .set('Authorization', `Bearer ${tokenFor('admin')}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
  });

  it('rejects a request where authenticate did not run', async () => {
    const response = await request(buildApp()).get('/role-only');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });
});
