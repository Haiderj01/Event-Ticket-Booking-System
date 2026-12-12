import { connectDatabase, disconnectDatabase } from '../config/db';
import { env } from '../config/env';
import { MongooseUserRepository } from '../repositories/UserRepository';
import { bcryptHasher } from '../security/password';
import { AdminSeeder } from '../services/AdminSeeder';

/** Creates (or promotes) the admin account configured in `.env`. */
async function main(): Promise<void> {
  await connectDatabase(env.mongoUri);

  const seeder = new AdminSeeder({
    users: new MongooseUserRepository(),
    hasher: bcryptHasher,
  });

  const result = await seeder.ensureAdmin(env.adminEmail, env.adminPassword);

  console.log(
    result.created
      ? `Admin created: ${env.adminEmail}`
      : `Admin already exists: ${env.adminEmail}`,
  );

  await disconnectDatabase();
}

main().catch(async (error: unknown) => {
  console.error('Seed failed:', error);
  await disconnectDatabase();
  process.exit(1);
});
