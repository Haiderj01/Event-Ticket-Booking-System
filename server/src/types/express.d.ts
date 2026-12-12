import type { Role } from '../repositories/UserRepository';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Populated by the `authenticate` middleware. */
      user?: {
        id: string;
        role: Role;
      };
      /** Parsed query data from the zod `validate` middleware. */
      validatedQuery?: unknown;
    }
  }
}

export {};
