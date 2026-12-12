import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { BookingRow } from './BookingRow';
import { makeBooking } from '../test/factories';

describe('BookingRow', () => {
  it('shows the booking snapshot, quantity and total', () => {
    render(<BookingRow booking={makeBooking()} onCancel={vi.fn()} />);

    expect(screen.getByText('Jazz Night')).toBeInTheDocument();
    expect(screen.getByText(/2 tickets/i)).toBeInTheDocument();
    expect(screen.getByText('$100.00')).toBeInTheDocument();
    expect(screen.getByText('confirmed')).toBeInTheDocument();
  });

  it('offers a cancel action only when the booking can be cancelled', () => {
    render(<BookingRow booking={makeBooking({ canCancel: false })} onCancel={vi.fn()} />);

    expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
  });

  it('reports the booking when cancel is clicked', async () => {
    const booking = makeBooking();
    const onCancel = vi.fn();
    const user = userEvent.setup();

    render(<BookingRow booking={booking} onCancel={onCancel} />);
    await user.click(screen.getByRole('button', { name: /cancel booking/i }));

    expect(onCancel).toHaveBeenCalledWith(booking);
  });

  it('marks cancelled bookings and never offers cancel', () => {
    render(
      <BookingRow
        booking={makeBooking({ status: 'cancelled', canCancel: false })}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByText('cancelled')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
  });
});
