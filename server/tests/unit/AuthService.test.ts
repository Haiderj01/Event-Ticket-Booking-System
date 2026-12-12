import type { CreateUserInput, UserRecord } from '../../src/repositories/UserRepository';
import { AuthService } from '../../src/services/AuthService';

const USER_ID = '507f1f77bcf86cd799439011';

function makeUser(overrides: Partial<UserRecord> = {}): UserRecord {
  return {
    id: USER_ID,
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    passwordHash: 'stored-hash',
    role: 'user',
    ...overrides,
  };
}

function buildService() {
  const users = {
    findByEmail: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    updateRole: jest.fn(),
  };
  const hasher = {
    hash: jest.fn(),
    verify: jest.fn(),
  };
  const tokens = { sign: jest.fn().mockReturnValue('signed-token') };

  return {
    service: new AuthService({ users, hasher, tokens }),
    users,
    hasher,
    tokens,
  };
}

describe('AuthService.register', () => {
  it('normalises email and name, hashes the password and forces the user role', async () => {
    const { service, users, hasher } = buildService();
    users.findByEmail.mockResolvedValue(null);
    hasher.hash.mockResolvedValue('new-hash');
    users.create.mockImplementation(async (input: CreateUserInput) => makeUser(input));

    const result = await service.register({
      name: '  Ada Lovelace  ',
      email: '  ADA@Example.com ',
      password: 'password123',
    });

    expect(users.findByEmail).toHaveBeenCalledWith('ada@example.com');
    expect(hasher.hash).toHaveBeenCalledWith('password123');
    expect(users.create).toHaveBeenCalledWith({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      passwordHash: 'new-hash',
      role: 'user',
    });
    expect(result.user).not.toHaveProperty('passwordHash');
    expect(result.token).toBe('signed-token');
  });

  it('maps a duplicate-key race to EMAIL_TAKEN', async () => {
    const { service, users, hasher } = buildService();
    users.findByEmail.mockResolvedValue(null);
    hasher.hash.mockResolvedValue('new-hash');
    users.create.mockRejectedValue({ code: 11000 });

    await expect(
      service.register({ name: 'Ada', email: 'ada@example.com', password: 'password123' }),
    ).rejects.toMatchObject({ code: 'EMAIL_TAKEN', httpStatus: 409 });
  });

  it('rethrows unexpected storage errors unchanged', async () => {
    const { service, users, hasher } = buildService();
    const failure = new Error('database on fire');
    users.findByEmail.mockResolvedValue(null);
    hasher.hash.mockResolvedValue('new-hash');
    users.create.mockRejectedValue(failure);

    await expect(
      service.register({ name: 'Ada', email: 'ada@example.com', password: 'password123' }),
    ).rejects.toBe(failure);
  });
});

describe('AuthService.login', () => {
  it('rejects an unknown email without hashing anything', async () => {
    const { service, users, hasher } = buildService();
    users.findByEmail.mockResolvedValue(null);

    await expect(
      service.login({ email: 'ghost@example.com', password: 'password123' }),
    ).rejects.toMatchObject({ code: 'UNAUTHENTICATED', httpStatus: 401 });

    expect(hasher.verify).not.toHaveBeenCalled();
  });

  it('rejects a wrong password with the same error', async () => {
    const { service, users, hasher } = buildService();
    users.findByEmail.mockResolvedValue(makeUser());
    hasher.verify.mockResolvedValue(false);

    await expect(
      service.login({ email: 'ada@example.com', password: 'wrong' }),
    ).rejects.toMatchObject({ code: 'UNAUTHENTICATED', httpStatus: 401 });
  });

  it('returns the public user and token for valid credentials', async () => {
    const { service, users, hasher, tokens } = buildService();
    users.findByEmail.mockResolvedValue(makeUser());
    hasher.verify.mockResolvedValue(true);

    const result = await service.login({
      email: ' ADA@example.com ',
      password: 'password123',
    });

    expect(users.findByEmail).toHaveBeenCalledWith('ada@example.com');
    expect(tokens.sign).toHaveBeenCalledWith({ sub: USER_ID, role: 'user' });
    expect(result.user).toEqual({
      id: USER_ID,
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'user',
    });
  });
});
