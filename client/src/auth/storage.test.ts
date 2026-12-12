import { beforeEach, describe, expect, it } from 'vitest';

import { AUTH_STORAGE_KEY, clearAuth, readAuth, writeAuth } from './storage';

const session = {
  user: {
    id: 'u1',
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    role: 'user' as const,
  },
  token: 'jwt-token',
};

beforeEach(() => {
  window.localStorage.clear();
});

describe('auth storage', () => {
  it('writes and reads a session round-trip', () => {
    writeAuth(session);

    expect(readAuth()).toEqual(session);
  });

  it('returns empty state when nothing is stored', () => {
    expect(readAuth()).toEqual({ user: null, token: null });
  });

  it('ignores corrupt stored JSON', () => {
    window.localStorage.setItem(AUTH_STORAGE_KEY, '{not json');

    expect(readAuth()).toEqual({ user: null, token: null });
  });

  it('clears the stored session', () => {
    writeAuth(session);

    clearAuth();

    expect(window.localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
    expect(readAuth()).toEqual({ user: null, token: null });
  });
});
