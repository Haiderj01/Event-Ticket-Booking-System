import { AxiosError } from 'axios';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { bookEvent } from '../api/events';
import { makeBooking, makeEvent } from '../test/factories';
import { BookModal } from './BookModal';

vi.mock('../api/events', () => ({
  bookEvent: vi.fn(),
}));

function axiosFailure(message: string, code: string) {
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    data: { error: { code, message } },
    status: 409,
    statusText: 'Conflict',
    headers: {},
    config: {} as never,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('BookModal', () => {
  it('computes the live total from the ticket quantity', async () => {
    const user = userEvent.setup();
    render(<BookModal event={makeEvent()} onClose={vi.fn()} onBooked={vi.fn()} />);

    expect(screen.getByText('$50.00')).toBeInTheDocument();

    const quantity = screen.getByLabelText(/tickets/i);
    await user.clear(quantity);
    await user.type(quantity, '3');

    expect(screen.getByText('$150.00')).toBeInTheDocument();
  });

  it('clamps the quantity between 1 and the seats available', async () => {
    const user = userEvent.setup();
    render(
      <BookModal
        event={makeEvent({ seatsAvailable: 5 })}
        onClose={vi.fn()}
        onBooked={vi.fn()}
      />,
    );

    const quantity = screen.getByLabelText(/tickets/i);

    await user.clear(quantity);
    await user.type(quantity, '999');
    expect(quantity).toHaveValue(5);

    await user.clear(quantity);
    await user.type(quantity, '0');
    expect(quantity).toHaveValue(1);
  });

  it('submits the selected quantity and reports the booking', async () => {
    const booking = makeBooking({ tickets: 2 });
    vi.mocked(bookEvent).mockResolvedValue(booking);
    const onBooked = vi.fn();
    const user = userEvent.setup();

    render(<BookModal event={makeEvent()} onClose={vi.fn()} onBooked={onBooked} />);

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => expect(onBooked).toHaveBeenCalledWith(booking));
    expect(bookEvent).toHaveBeenCalledWith('e1', 1);
  });

  it('shows the server error inline and stays open', async () => {
    vi.mocked(bookEvent).mockRejectedValue(
      axiosFailure('Not enough seats available', 'INSUFFICIENT_SEATS'),
    );
    const onBooked = vi.fn();
    const onClose = vi.fn();
    const user = userEvent.setup();

    render(<BookModal event={makeEvent()} onClose={onClose} onBooked={onBooked} />);
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(
      await screen.findByText('Not enough seats available'),
    ).toBeInTheDocument();
    expect(onBooked).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });
});
