import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { cancelBooking, fetchMyBookings } from '../api/bookings';
import { writeAuth } from '../auth/storage';
import { ToastProvider } from '../components/Toast';
import { AuthProvider } from '../context/AuthContext';
import { makeBooking } from '../test/factories';
import { BookingsPage } from './BookingsPage';

vi.mock('../api/bookings', () => ({
  fetchMyBookings: vi.fn(),
  cancelBooking: vi.fn(),
}));

function renderPage() {
  writeAuth({
    user: { id: 'u1', name: 'Ada', email: 'ada@example.com', role: 'user' },
    token: 'jwt-token',
  });

  return render(
    <MemoryRouter>
      <AuthProvider>
        <ToastProvider>
          <BookingsPage />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  vi.clearAllMocks();
});

describe('BookingsPage', () => {
  it('lists the user bookings from the API', async () => {
    vi.mocked(fetchMyBookings).mockResolvedValue([
      makeBooking({ eventName: 'Jazz Night' }),
      makeBooking({ id: 'b2', eventName: 'Rock Concert' }),
    ]);

    renderPage();

    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
    expect(screen.getByText('Rock Concert')).toBeInTheDocument();
  });

  it('shows an empty state when the user has no bookings', async () => {
    vi.mocked(fetchMyBookings).mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
  });

  it('shows an error state when loading fails', async () => {
    vi.mocked(fetchMyBookings).mockRejectedValue(new Error('network down'));

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not load bookings/i);
  });

  it('asks for confirmation before cancelling', async () => {
    vi.mocked(fetchMyBookings).mockResolvedValue([makeBooking()]);
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('button', { name: /cancel booking/i }));

    const dialog = screen.getByRole('dialog', { name: /cancel booking/i });

    expect(within(dialog).getByText(/jazz night/i)).toBeInTheDocument();
    expect(cancelBooking).not.toHaveBeenCalled();
  });

  it('cancels the booking and updates the row in place', async () => {
    const booking = makeBooking();
    vi.mocked(fetchMyBookings).mockResolvedValue([booking]);
    vi.mocked(cancelBooking).mockResolvedValue(
      makeBooking({ status: 'cancelled', canCancel: false }),
    );
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('button', { name: /cancel booking/i }));
    await user.click(screen.getByRole('button', { name: /yes, cancel/i }));

    await waitFor(() => expect(cancelBooking).toHaveBeenCalledWith(booking.id));
    expect(await screen.findByText('cancelled')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/cancelled/i);
  });

  it('keeps the booking when the dialog is dismissed', async () => {
    vi.mocked(fetchMyBookings).mockResolvedValue([makeBooking()]);
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('button', { name: /cancel booking/i }));
    await user.click(screen.getByRole('button', { name: /keep booking/i }));

    expect(cancelBooking).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /cancel booking/i })).toBeInTheDocument();
  });
});
