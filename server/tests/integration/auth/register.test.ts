import request from 'supertest';

import { app } from '../../../src/app';
import { UserModel } from '../../../src/models/User';
import {
  clearTestDatabase,
  connectTestDatabase,
  disconnectTestDatabase,
} from '../../helpers/db';

beforeAll(connectTestDatabase);
afterAll(disconnectTestDatabase);
beforeEach(clearTestDatabase);

const validUser = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  password: 'password123',
};

describe('POST /api/auth/register', () => {
  it('creates a user and returns 201 with a token', async () => {
    const response = await request(app).post('/api/auth/register').send(validUser);

    expect(response.status).toBe(201);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toMatchObject({
      name: validUser.name,
      email: validUser.email,
      role: 'user',
    });
    expect(response.body.user.id).toEqual(expect.any(String));
    expect(response.body.user).not.toHaveProperty('passwordHash');
  });

  it('rejects a duplicate email (case-insensitive) with 409 EMAIL_TAKEN', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'ADA@EXAMPLE.COM' });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('returns 400 VALIDATION_ERROR for an invalid email and short password', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'not-an-email', password: 'short' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: 'email' }),
        expect.objectContaining({ path: 'password' }),
      ]),
    );
  });

  it('ignores a client-supplied role and always creates a normal user', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, role: 'admin' });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('user');

    const stored = await UserModel.findOne({ email: validUser.email });
    expect(stored?.role).toBe('user');
  });

  it('stores the password hashed, never in plain text', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const stored = await UserModel.findOne({ email: validUser.email });

    expect(stored?.passwordHash).toBeDefined();
    expect(stored?.passwordHash).not.toBe(validUser.password);
    expect(stored?.passwordHash.startsWith('$2')).toBe(true);
  });
});
