import bcrypt from 'bcryptjs';

/** Salt rounds for bcrypt; the kata requires a cost of at least 10. */
const SALT_ROUNDS = 10;

/** Abstraction over password hashing so services stay unit-testable. */
export interface PasswordHasher {
  hash(plainPassword: string): Promise<string>;
  verify(plainPassword: string, passwordHash: string): Promise<boolean>;
}

export const bcryptHasher: PasswordHasher = {
  hash: (plainPassword) => bcrypt.hash(plainPassword, SALT_ROUNDS),
  verify: (plainPassword, passwordHash) => bcrypt.compare(plainPassword, passwordHash),
};
