import jwt from 'jsonwebtoken';

/** Must match the fallback secret in `src/security/tokens.ts`. */
const TEST_SECRET = 'test-only-secret';
const TEST_USER_ID = '507f1f77bcf86cd799439011';

/** Builds an Authorization header without hitting the auth endpoints. */
export function bearerFor(
  role: 'user' | 'admin',
  userId: string = TEST_USER_ID,
): string {
  const token = jwt.sign({ sub: userId, role }, TEST_SECRET);
  return `Bearer ${token}`;
}

/** A date in the future, offset in days from now. */
export function futureDate(daysFromNow = 7): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

/** A date in the past, offset in days from now. */
export function pastDate(daysAgo = 7): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

export interface EventPayload {
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  price: number;
  seatsAvailable: number;
}

/** Valid event payload; override any field per test. */
export function validEvent(overrides: Partial<EventPayload> = {}): EventPayload {
  return {
    code: 'con-001',
    name: 'Tech Conference',
    venue: 'Grand Hall',
    category: 'conference',
    dateTime: futureDate(),
    price: 100,
    seatsAvailable: 50,
    ...overrides,
  };
}
