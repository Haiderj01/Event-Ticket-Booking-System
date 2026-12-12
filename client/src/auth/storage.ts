import type { User } from '../types';

export const AUTH_STORAGE_KEY = 'etb.auth';

export interface StoredAuth {
  user: User | null;
  token: string | null;
}

const EMPTY: StoredAuth = { user: null, token: null };

/** Reads the persisted session, tolerating absent or corrupt data. */
export function readAuth(): StoredAuth {
  const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);

  if (!raw) {
    return { ...EMPTY };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<StoredAuth>;

    if (!parsed.user || !parsed.token) {
      return { ...EMPTY };
    }

    return { user: parsed.user, token: parsed.token };
  } catch {
    return { ...EMPTY };
  }
}

/** Persists the session so a refresh keeps the user logged in. */
export function writeAuth(session: { user: User; token: string }): void {
  try {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Storage may be unavailable (private mode); the in-memory session still works.
  }
}

export function clearAuth(): void {
  window.localStorage.removeItem(AUTH_STORAGE_KEY);
}
