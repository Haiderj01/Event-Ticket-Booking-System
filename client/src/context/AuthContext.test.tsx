import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { login as apiLogin } from '../api/auth';
import { notifyUnauthorized } from '../auth/authEvents';
import { AUTH_STORAGE_KEY, readAuth, writeAuth } from '../auth/storage';
import { AuthProvider, useAuth } from './AuthContext';

vi.mock('../api/auth', () => ({
  login: vi.fn(),
  register: vi.fn(),
}));

const session = {
  user: {
    id: 'u1',
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    role: 'user' as const,
  },
  token: 'jwt-token',
};

function Probe() {
  const { user, token, login, logout } = useAuth();

  return (
    <div>
      <p>user:{user?.email ?? 'none'}</p>
      <p>token:{token ?? 'none'}</p>
      <button onClick={() => void login({ email: 'ada@example.com', password: 'password123' })}>
        login
      </button>
      <button onClick={logout}>logout</button>
    </div>
  );
}

function renderProbe() {
  return render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  vi.clearAllMocks();
});

describe('AuthProvider', () => {
  it('restores a stored session on mount', () => {
    writeAuth(session);

    renderProbe();

    expect(screen.getByText('user:ada@example.com')).toBeInTheDocument();
    expect(screen.getByText('token:jwt-token')).toBeInTheDocument();
  });

  it('stores the session after a successful login', async () => {
    vi.mocked(apiLogin).mockResolvedValue(session);
    const user = userEvent.setup();

    renderProbe();
    await user.click(screen.getByRole('button', { name: 'login' }));

    expect(apiLogin).toHaveBeenCalledWith({
      email: 'ada@example.com',
      password: 'password123',
    });
    expect(screen.getByText('user:ada@example.com')).toBeInTheDocument();
    expect(readAuth()).toEqual(session);
  });

  it('clears the session on logout', async () => {
    writeAuth(session);
    const user = userEvent.setup();

    renderProbe();
    await user.click(screen.getByRole('button', { name: 'logout' }));

    expect(screen.getByText('user:none')).toBeInTheDocument();
    expect(window.localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });

  it('logs out when the API reports a 401', () => {
    writeAuth(session);

    renderProbe();
    act(() => notifyUnauthorized());

    expect(screen.getByText('user:none')).toBeInTheDocument();
    expect(readAuth()).toEqual({ user: null, token: null });
  });
});
