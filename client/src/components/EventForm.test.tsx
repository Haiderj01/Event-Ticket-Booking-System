import { AxiosError } from 'axios';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EventForm } from './EventForm';
import { makeEvent } from '../test/factories';

function duplicateCodeError() {
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    data: {
      error: { code: 'DUPLICATE_EVENT_CODE', message: "Event code 'JAZZ-1' already exists" },
    },
    status: 409,
    statusText: 'Conflict',
    headers: {},
    config: {} as never,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('EventForm', () => {
  it('creates an event, sending the date as an ISO timestamp', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(<EventForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await user.type(screen.getByLabelText(/event code/i), 'JAZZ-1');
    await user.type(screen.getByLabelText(/^name$/i), 'Jazz Night');
    await user.type(screen.getByLabelText(/venue/i), 'Grand Hall');
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
    await user.type(screen.getByLabelText(/date and time/i), '2030-01-15T18:30');
    await user.clear(screen.getByLabelText(/price/i));
    await user.type(screen.getByLabelText(/price/i), '49.99');
    await user.clear(screen.getByLabelText(/seats available/i));
    await user.type(screen.getByLabelText(/seats available/i), '120');

    await user.click(screen.getByRole('button', { name: /save event/i }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        code: 'JAZZ-1',
        name: 'Jazz Night',
        venue: 'Grand Hall',
        category: 'concert',
        dateTime: new Date('2030-01-15T18:30').toISOString(),
        price: 49.99,
        seatsAvailable: 120,
      }),
    );
  });

  it('prefills in edit mode and submits the changes', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(
      <EventForm
        initial={makeEvent({ name: 'Jazz Night' })}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByLabelText(/event code/i)).toHaveValue('JAZZ-1');
    expect(screen.getByLabelText(/^name$/i)).toHaveValue('Jazz Night');

    await user.clear(screen.getByLabelText(/^name$/i));
    await user.type(screen.getByLabelText(/^name$/i), 'Jazz Night Deluxe');
    await user.click(screen.getByRole('button', { name: /save event/i }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Jazz Night Deluxe' }),
      ),
    );
  });

  it('shows a duplicate-code error on the code field', async () => {
    const onSubmit = vi.fn().mockRejectedValue(duplicateCodeError());
    const user = userEvent.setup();

    render(<EventForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await user.type(screen.getByLabelText(/event code/i), 'JAZZ-1');
    await user.type(screen.getByLabelText(/^name$/i), 'Jazz Night');
    await user.type(screen.getByLabelText(/venue/i), 'Grand Hall');
    await user.type(screen.getByLabelText(/date and time/i), '2030-01-15T18:30');
    await user.click(screen.getByRole('button', { name: /save event/i }));

    expect(
      await screen.findByText(/event code 'JAZZ-1' already exists/i),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/event code/i)).toHaveAttribute('aria-invalid', 'true');
  });

  it('requires the mandatory fields before calling the API', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();

    render(<EventForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /save event/i }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/event code is required/i)).toBeInTheDocument();
  });
});
