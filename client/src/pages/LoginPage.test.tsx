import { AxiosError } from 'axios';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { login } from '../api/auth';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from './LoginPage';

vi.mock('../api/auth', () => ({
  login: vi.fn(),
  register: vi.fn(),
}));

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<h1>Dashboard</h1>} />
          <Route path="/register" element={<h1>Register</h1>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

function badCredentials() {
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    data: { error: { code: 'UNAUTHENTICATED', message: 'Invalid email or password' } },
    status: 401,
    statusText: 'Unauthorized',
    headers: {},
    config: {} as never,
  });
}

beforeEach(() => {
  window.localStorage.clear();
  vi.clearAllMocks();
});

describe('LoginPage', () => {
  it('signs in and redirects to the dashboard', async () => {
    vi.mocked(login).mockResolvedValue({
      user: { id: 'u1', name: 'Ada', email: 'ada@example.com', role: 'user' },
      token: 'jwt-token',
    });
    const user = userEvent.setup();

    renderPage();
    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() =>
      expect(login).toHaveBeenCalledWith({
        email: 'ada@example.com',
        password: 'password123',
      }),
    );
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  });

  it('shows the server message for bad credentials', async () => {
    vi.mocked(login).mockRejectedValue(badCredentials());
    const user = userEvent.setup();

    renderPage();
    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'wrong-password');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid email or password/i);
  });

  it('links to the registration page', () => {
    renderPage();

    expect(screen.getByRole('link', { name: /create one/i })).toHaveAttribute(
      'href',
      '/register',
    );
  });
});
