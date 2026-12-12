import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchUpcomingEvents, searchEvents } from '../api/events';
import { writeAuth } from '../auth/storage';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../components/Toast';
import { makeEvent } from '../test/factories';
import { DashboardPage } from './DashboardPage';

vi.mock('../api/events', () => ({
  fetchUpcomingEvents: vi.fn(),
  searchEvents: vi.fn(),
}));

function renderPage(initialEntry = '/') {
  writeAuth({
    user: { id: 'u1', name: 'Ada', email: 'ada@example.com', role: 'user' },
    token: 'jwt-token',
  });

  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <ToastProvider>
          <DashboardPage />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  vi.clearAllMocks();
});

describe('DashboardPage', () => {
  it('lists upcoming events returned by the API', async () => {
    vi.mocked(fetchUpcomingEvents).mockResolvedValue([
      makeEvent({ name: 'Jazz Night' }),
      makeEvent({ id: 'e2', code: 'ROCK-1', name: 'Rock Concert' }),
    ]);

    renderPage();

    expect(await screen.findByRole('heading', { name: 'Jazz Night' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Rock Concert' })).toBeInTheDocument();
  });

  it('uses the search endpoint when filters are present in the URL', async () => {
    vi.mocked(searchEvents).mockResolvedValue([makeEvent({ name: 'Jazz Night' })]);

    renderPage('/?q=jazz&category=concert');

    expect(await screen.findByRole('heading', { name: 'Jazz Night' })).toBeInTheDocument();
    expect(searchEvents).toHaveBeenCalledWith(
      expect.objectContaining({ q: 'jazz', category: 'concert' }),
    );
    expect(fetchUpcomingEvents).not.toHaveBeenCalled();
  });

  it('shows an empty state when nothing matches', async () => {
    vi.mocked(fetchUpcomingEvents).mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText(/no events found/i)).toBeInTheDocument();
  });

  it('shows an error state when the request fails', async () => {
    vi.mocked(fetchUpcomingEvents).mockRejectedValue(new Error('network down'));

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not load events/i);
  });
});
