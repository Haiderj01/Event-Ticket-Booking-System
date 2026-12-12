import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import * as authApi from '../api/auth';
import { subscribeToUnauthorized } from '../auth/authEvents';
import { clearAuth, readAuth, writeAuth } from '../auth/storage';
import type { AuthSession, LoginInput, RegisterInput, User } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  login(input: LoginInput): Promise<void>;
  register(input: RegisterInput): Promise<void>;
  logout(): void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function storedSession(): AuthSession | null {
  const stored = readAuth();
  return stored.user && stored.token ? { user: stored.user, token: stored.token } : null;
}

/** Owns the session and keeps localStorage in sync with it. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(storedSession);

  useEffect(
    () =>
      subscribeToUnauthorized(() => {
        clearAuth();
        setSession(null);
      }),
    [],
  );

  const applySession = useCallback((next: AuthSession) => {
    writeAuth(next);
    setSession(next);
  }, []);

  const login = useCallback(
    async (input: LoginInput) => {
      applySession(await authApi.login(input));
    },
    [applySession],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      applySession(await authApi.register(input));
    },
    [applySession],
  );

  const logout = useCallback(() => {
    clearAuth();
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      login,
      register,
      logout,
    }),
    [session, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }

  return context;
}
