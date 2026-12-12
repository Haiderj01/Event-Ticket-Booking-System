import { AppError } from '../errors/AppError';
import type {
  CreateUserInput,
  Role,
  UserRecord,
  UserRepository,
} from '../repositories/UserRepository';
import type { PasswordHasher } from '../security/password';
import type { TokenSigner } from '../security/tokens';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthDependencies {
  users: UserRepository;
  hasher: PasswordHasher;
  tokens: TokenSigner;
}

function toPublicUser(user: UserRecord): PublicUser {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 11000
  );
}

/** Registration and login rules. Never exposes password hashes. */
export class AuthService {
  constructor(private readonly deps: AuthDependencies) {}

  /**
   * Registers a normal user. Any client-supplied role is ignored: accounts
   * are only promoted through the seed script.
   */
  async register(input: RegisterInput): Promise<AuthResult> {
    const email = input.email.trim().toLowerCase();

    if (await this.deps.users.findByEmail(email)) {
      throw new AppError('EMAIL_TAKEN', 'Email is already registered', 409);
    }

    const passwordHash = await this.deps.hasher.hash(input.password);
    const data: CreateUserInput = {
      name: input.name.trim(),
      email,
      passwordHash,
      role: 'user',
    };

    try {
      const user = await this.deps.users.create(data);
      return { user: toPublicUser(user), token: this.issueToken(user) };
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new AppError('EMAIL_TAKEN', 'Email is already registered', 409);
      }
      throw error;
    }
  }

  /** Authenticates credentials; unknown email and wrong password look alike. */
  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.deps.users.findByEmail(input.email.trim().toLowerCase());
    const passwordMatches = user
      ? await this.deps.hasher.verify(input.password, user.passwordHash)
      : false;

    if (!user || !passwordMatches) {
      throw new AppError('UNAUTHENTICATED', 'Invalid email or password', 401);
    }

    return { user: toPublicUser(user), token: this.issueToken(user) };
  }

  private issueToken(user: UserRecord): string {
    return this.deps.tokens.sign({ sub: user.id, role: user.role });
  }
}
