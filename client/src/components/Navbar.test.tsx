import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';

import type { Role } from '../types';
import { writeAuth } from '../auth/storage';
import { AuthProvider } from '../context/AuthContext';
import { Navbar } from './Navbar';

function renderNavbar(role?: Role) {
  if (role) {
    writeAuth({
      user: { id: 'u1', name: 'Ada', email: 'ada@example.com', role },
      token: 'jwt-token',
    });
  }

  return render(
    <MemoryRouter initialEntries={['/']}>
      <AuthProvider>
        <Routes>
          <Route path="*" element={<Navbar />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

describe('Navbar', () => {
  it('shows sign-in links to anonymous visitors', () => {
    renderNavbar();

    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: /register/i })).toHaveAttribute('href', '/register');
    expect(screen.queryByRole('link', { name: /my bookings/i })).not.toBeInTheDocument();
  });

  it('shows the user links and hides the admin link for regular users', () => {
    renderNavbar('user');

    expect(screen.getByRole('link', { name: /my bookings/i })).toBeInTheDocument();
    expect(screen.getByText('Ada')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /admin/i })).not.toBeInTheDocument();
  });

  it('shows the admin link for admins', () => {
    renderNavbar('admin');

    expect(screen.getByRole('link', { name: /admin/i })).toHaveAttribute('href', '/admin');
  });

  it('logs out and returns to the login page', async () => {
    const user = userEvent.setup();

    renderNavbar('user');
    await user.click(screen.getByRole('button', { name: /log out/i }));

    expect(screen.getByRole('link', { name: /sign in/i })).toBeInTheDocument();
    expect(window.localStorage.getItem('etb.auth')).toBeNull();
  });
});
