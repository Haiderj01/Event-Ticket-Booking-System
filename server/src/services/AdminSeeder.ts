import type { PasswordHasher } from '../security/password';
import type { UserRepository } from '../repositories/UserRepository';

export interface AdminSeederDependencies {
  users: UserRepository;
  hasher: PasswordHasher;
}

export interface SeedResult {
  created: boolean;
}

/** Ensures the configured admin account exists (safe to run repeatedly). */
export class AdminSeeder {
  constructor(private readonly deps: AdminSeederDependencies) {}

  /**
   * Ensures an admin account exists for the given email. Existing accounts
   * are promoted in place when needed, so re-running the seed is safe.
   */
  async ensureAdmin(email: string, password: string): Promise<SeedResult> {
    const normalisedEmail = email.trim().toLowerCase();
    const existing = await this.deps.users.findByEmail(normalisedEmail);

    if (existing) {
      if (existing.role !== 'admin') {
        await this.deps.users.updateRole(existing.id, 'admin');
      }
      return { created: false };
    }

    const passwordHash = await this.deps.hasher.hash(password);

    await this.deps.users.create({
      name: 'Administrator',
      email: normalisedEmail,
      passwordHash,
      role: 'admin',
    });

    return { created: true };
  }
}
