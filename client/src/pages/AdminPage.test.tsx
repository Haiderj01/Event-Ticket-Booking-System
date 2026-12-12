import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createEvent,
  deleteEvent,
  searchEvents,
  updateEvent,
} from '../api/events';
import { writeAuth } from '../auth/storage';
import { ToastProvider } from '../components/Toast';
import { AuthProvider } from '../context/AuthContext';
import { makeEvent } from '../test/factories';
import { AdminPage } from './AdminPage';

vi.mock('../api/events', () => ({
  searchEvents: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn(),
  addSeats: vi.fn(),
}));

function renderPage() {
  writeAuth({
    user: { id: 'a1', name: 'Admin', email: 'admin@example.com', role: 'admin' },
    token: 'admin-token',
  });

  return render(
    <AuthProvider>
      <ToastProvider>
        <AdminPage />
      </ToastProvider>
    </AuthProvider>,
  );
}

async function fillRequiredFields(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/event code/i), 'NEW-1');
  await user.type(screen.getByLabelText(/^name$/i), 'New Event');
  await user.type(screen.getByLabelText(/venue/i), 'Main Hall');
  await user.type(screen.getByLabelText(/date and time/i), '2030-05-01T20:00');
}

beforeEach(() => {
  window.localStorage.clear();
  vi.clearAllMocks();
});

describe('AdminPage', () => {
  it('lists events in a table', async () => {
    vi.mocked(searchEvents).mockResolvedValue([
      makeEvent({ name: 'Jazz Night' }),
      makeEvent({ id: 'e2', code: 'ROCK-1', name: 'Rock Concert' }),
    ]);

    renderPage();

    expect(await screen.findByRole('cell', { name: 'Jazz Night' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Rock Concert' })).toBeInTheDocument();
  });

  it('creates an event and adds it to the table', async () => {
    vi.mocked(searchEvents).mockResolvedValue([]);
    vi.mocked(createEvent).mockResolvedValue(
      makeEvent({ id: 'e9', code: 'NEW-1', name: 'New Event' }),
    );
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('button', { name: /new event/i }));
    await fillRequiredFields(user);
    await user.click(screen.getByRole('button', { name: /save event/i }));

    await waitFor(() => expect(createEvent).toHaveBeenCalled());
    expect(await screen.findByRole('cell', { name: 'New Event' })).toBeInTheDocument();
  });

  it('edits an existing event through the same form', async () => {
    const existing = makeEvent({ name: 'Jazz Night' });
    vi.mocked(searchEvents).mockResolvedValue([existing]);
    vi.mocked(updateEvent).mockResolvedValue({ ...existing, name: 'Jazz Night Deluxe' });
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('button', { name: /edit jazz night/i }));
    await user.clear(screen.getByLabelText(/^name$/i));
    await user.type(screen.getByLabelText(/^name$/i), 'Jazz Night Deluxe');
    await user.click(screen.getByRole('button', { name: /save event/i }));

    await waitFor(() =>
      expect(updateEvent).toHaveBeenCalledWith('e1', expect.objectContaining({
        name: 'Jazz Night Deluxe',
      })),
    );
    expect(await screen.findByRole('cell', { name: 'Jazz Night Deluxe' })).toBeInTheDocument();
  });

  it('deletes an event after confirmation', async () => {
    vi.mocked(searchEvents).mockResolvedValue([makeEvent({ name: 'Jazz Night' })]);
    vi.mocked(deleteEvent).mockResolvedValue(undefined);
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('button', { name: /delete jazz night/i }));

    expect(deleteEvent).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /yes, delete/i }));

    await waitFor(() => expect(deleteEvent).toHaveBeenCalledWith('e1'));
    await waitFor(() =>
      expect(screen.queryByRole('cell', { name: 'Jazz Night' })).not.toBeInTheDocument(),
    );
  });

  it('opens the add-seats dialog for an event', async () => {
    vi.mocked(searchEvents).mockResolvedValue([makeEvent({ name: 'Jazz Night' })]);
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('button', { name: /add seats to jazz night/i }));

    expect(screen.getByRole('dialog', { name: /add seats/i })).toBeInTheDocument();
  });
});
