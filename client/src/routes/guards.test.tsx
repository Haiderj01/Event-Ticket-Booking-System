import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';

import type { Role } from '../types';
import { writeAuth } from '../auth/storage';
import { AuthProvider } from '../context/AuthContext';
import { AdminRoute } from './AdminRoute';
import { ProtectedRoute } from './ProtectedRoute';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<h1>Login</h1>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<h1>Dashboard</h1>} />
          </Route>
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<h1>Admin panel</h1>} />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

function loginAs(role: Role) {
  writeAuth({
    user: { id: 'u1', name: 'User', email: 'user@example.com', role },
    token: 'jwt-token',
  });
}

beforeEach(() => {
  window.localStorage.clear();
});

describe('ProtectedRoute', () => {
  it('redirects anonymous visitors to the login page', () => {
    renderAt('/');

    expect(screen.getByRole('heading', { name: 'Login' })).toBeInTheDocument();
  });

  it('renders the protected page when a token exists', () => {
    loginAs('user');

    renderAt('/');

    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  });
});

describe('AdminRoute', () => {
  it('redirects non-admins to the dashboard', () => {
    loginAs('user');

    renderAt('/admin');

    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  });

  it('redirects anonymous visitors to the login page', () => {
    renderAt('/admin');

    expect(screen.getByRole('heading', { name: 'Login' })).toBeInTheDocument();
  });

  it('renders the admin page for admins', () => {
    loginAs('admin');

    renderAt('/admin');

    expect(screen.getByRole('heading', { name: 'Admin panel' })).toBeInTheDocument();
  });
});
