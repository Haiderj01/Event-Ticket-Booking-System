import { AdminSeeder } from '../../../src/services/AdminSeeder';
import { MongooseUserRepository } from '../../../src/repositories/UserRepository';
import { bcryptHasher } from '../../../src/security/password';
import { UserModel } from '../../../src/models/User';
import {
  clearTestDatabase,
  connectTestDatabase,
  disconnectTestDatabase,
} from '../../helpers/db';

beforeAll(connectTestDatabase);
afterAll(disconnectTestDatabase);
beforeEach(clearTestDatabase);

function buildSeeder(): AdminSeeder {
  return new AdminSeeder({
    users: new MongooseUserRepository(),
    hasher: bcryptHasher,
  });
}

describe('AdminSeeder', () => {
  it('creates the admin once and is idempotent on repeat runs', async () => {
    const seeder = buildSeeder();

    const first = await seeder.ensureAdmin('admin@example.com', 'admin-pass-123');
    const second = await seeder.ensureAdmin('admin@example.com', 'admin-pass-123');

    expect(first.created).toBe(true);
    expect(second.created).toBe(false);

    const admins = await UserModel.find({ role: 'admin' });

    expect(admins).toHaveLength(1);
    expect(admins[0].email).toBe('admin@example.com');
    expect(admins[0].passwordHash.startsWith('$2')).toBe(true);
    expect(admins[0].passwordHash).not.toBe('admin-pass-123');
  });
});
