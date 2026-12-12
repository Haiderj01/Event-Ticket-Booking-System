import type { CreateUserInput, UserRecord } from '../../src/repositories/UserRepository';
import { AdminSeeder } from '../../src/services/AdminSeeder';

const ADMIN_ID = '507f1f77bcf86cd799439011';

function makeUser(overrides: Partial<UserRecord> = {}): UserRecord {
  return {
    id: ADMIN_ID,
    name: 'Administrator',
    email: 'admin@example.com',
    passwordHash: 'stored-hash',
    role: 'admin',
    ...overrides,
  };
}

function buildSeeder() {
  const users = {
    findByEmail: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    updateRole: jest.fn().mockResolvedValue(undefined),
  };
  const hasher = {
    hash: jest.fn().mockResolvedValue('new-hash'),
    verify: jest.fn(),
  };

  return { seeder: new AdminSeeder({ users, hasher }), users, hasher };
}

describe('AdminSeeder.ensureAdmin', () => {
  it('creates the admin with a hash when the email is unknown', async () => {
    const { seeder, users, hasher } = buildSeeder();
    users.findByEmail.mockResolvedValue(null);
    users.create.mockImplementation(async (input: CreateUserInput) => makeUser(input));

    const result = await seeder.ensureAdmin('  ADMIN@example.com ', 'admin-pass-123');

    expect(users.findByEmail).toHaveBeenCalledWith('admin@example.com');
    expect(hasher.hash).toHaveBeenCalledWith('admin-pass-123');
    expect(users.create).toHaveBeenCalledWith({
      name: 'Administrator',
      email: 'admin@example.com',
      passwordHash: 'new-hash',
      role: 'admin',
    });
    expect(result).toEqual({ created: true });
  });

  it('does nothing when the admin already exists', async () => {
    const { seeder, users, hasher } = buildSeeder();
    users.findByEmail.mockResolvedValue(makeUser());

    const result = await seeder.ensureAdmin('admin@example.com', 'admin-pass-123');

    expect(result).toEqual({ created: false });
    expect(users.create).not.toHaveBeenCalled();
    expect(users.updateRole).not.toHaveBeenCalled();
    expect(hasher.hash).not.toHaveBeenCalled();
  });

  it('promotes an existing normal user to admin', async () => {
    const { seeder, users } = buildSeeder();
    users.findByEmail.mockResolvedValue(makeUser({ role: 'user' }));

    const result = await seeder.ensureAdmin('admin@example.com', 'admin-pass-123');

    expect(result).toEqual({ created: false });
    expect(users.updateRole).toHaveBeenCalledWith(ADMIN_ID, 'admin');
    expect(users.create).not.toHaveBeenCalled();
  });
});
