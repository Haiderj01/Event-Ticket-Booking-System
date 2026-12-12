import request from 'supertest';

import { app } from '../../../src/app';
import {
  clearTestDatabase,
  connectTestDatabase,
  disconnectTestDatabase,
} from '../../helpers/db';

beforeAll(connectTestDatabase);
afterAll(disconnectTestDatabase);
beforeEach(clearTestDatabase);

const credentials = {
  name: 'Grace Hopper',
  email: 'grace@example.com',
  password: 'password123',
};

async function registerUser(): Promise<void> {
  await request(app).post('/api/auth/register').send(credentials);
}

describe('POST /api/auth/login', () => {
  it('returns 200 with a token for valid credentials', async () => {
    await registerUser();

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: credentials.email, password: credentials.password });

    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toMatchObject({
      email: credentials.email,
      role: 'user',
    });
    expect(response.body.user).not.toHaveProperty('passwordHash');
  });

  it('returns the same 401 for a wrong password and an unknown email', async () => {
    await registerUser();

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: credentials.email, password: 'wrong-password' });

    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: credentials.password });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error.code).toBe('UNAUTHENTICATED');
    expect(unknownEmail.body.error.code).toBe('UNAUTHENTICATED');
    expect(wrongPassword.body.error.message).toBe(unknownEmail.body.error.message);
  });
});
