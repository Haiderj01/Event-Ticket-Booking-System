import type { UserDocument } from '../models/User';
import { UserModel } from '../models/User';

export type Role = 'user' | 'admin';

/** Persistence-agnostic representation of a user. */
export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

/** Data-access contract used by services (dependency inversion). */
export interface UserRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
  create(input: CreateUserInput): Promise<UserRecord>;
  updateRole(id: string, role: Role): Promise<void>;
}

function toRecord(user: UserDocument): UserRecord {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    passwordHash: user.passwordHash,
    role: user.role as Role,
  };
}

/** Mongoose implementation of {@link UserRepository}. */
export class MongooseUserRepository implements UserRepository {
  async findByEmail(email: string): Promise<UserRecord | null> {
    const user = await UserModel.findOne({ email: email.toLowerCase() });
    return user ? toRecord(user) : null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    const user = await UserModel.findById(id);
    return user ? toRecord(user) : null;
  }

  async create(input: CreateUserInput): Promise<UserRecord> {
    const user = await UserModel.create(input);
    return toRecord(user);
  }

  async updateRole(id: string, role: Role): Promise<void> {
    await UserModel.updateOne({ _id: id }, { $set: { role } });
  }
}
