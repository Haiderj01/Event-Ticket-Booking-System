import { AxiosError } from 'axios';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { addSeats } from '../api/events';
import { makeEvent } from '../test/factories';
import { AddSeatsModal } from './AddSeatsModal';

vi.mock('../api/events', () => ({
  addSeats: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('AddSeatsModal', () => {
  it('adds the requested number of seats', async () => {
    const event = makeEvent({ seatsAvailable: 10 });
    const updated = makeEvent({ seatsAvailable: 35 });
    vi.mocked(addSeats).mockResolvedValue(updated);
    const onAdded = vi.fn();
    const user = userEvent.setup();

    render(<AddSeatsModal event={event} onClose={vi.fn()} onAdded={onAdded} />);

    const input = screen.getByLabelText(/seats to add/i);
    await user.clear(input);
    await user.type(input, '25');
    await user.click(screen.getByRole('button', { name: /add seats/i }));

    await waitFor(() => expect(onAdded).toHaveBeenCalledWith(updated));
    expect(addSeats).toHaveBeenCalledWith('e1', 25);
  });

  it('rejects a non-positive or fractional quantity before calling the API', async () => {
    const user = userEvent.setup();

    render(<AddSeatsModal event={makeEvent()} onClose={vi.fn()} onAdded={vi.fn()} />);

    const input = screen.getByLabelText(/seats to add/i);
    await user.clear(input);
    await user.type(input, '0');
    await user.click(screen.getByRole('button', { name: /add seats/i }));

    expect(addSeats).not.toHaveBeenCalled();
    expect(screen.getByText(/whole number of at least 1/i)).toBeInTheDocument();
  });

  it('shows a server error inline and keeps the dialog open', async () => {
    vi.mocked(addSeats).mockRejectedValue(
      new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
        data: { error: { code: 'VALIDATION_ERROR', message: 'seats must be a positive integer' } },
        status: 400,
        statusText: 'Bad Request',
        headers: {},
        config: {} as never,
      }),
    );
    const onAdded = vi.fn();
    const onClose = vi.fn();
    const user = userEvent.setup();

    render(<AddSeatsModal event={makeEvent()} onClose={onClose} onAdded={onAdded} />);
    await user.click(screen.getByRole('button', { name: /add seats/i }));

    expect(await screen.findByText(/seats must be a positive integer/i)).toBeInTheDocument();
    expect(onAdded).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });
});
