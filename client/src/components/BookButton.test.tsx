import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { BookButton } from './BookButton';
import { makeEvent } from '../test/factories';

describe('BookButton', () => {
  it('opens the booking flow for an available event', async () => {
    const onBook = vi.fn();
    const user = userEvent.setup();

    render(<BookButton event={makeEvent()} onBook={onBook} />);
    await user.click(screen.getByRole('button', { name: /book tickets/i }));

    expect(onBook).toHaveBeenCalledTimes(1);
  });

  it('is disabled and labelled "Sold out" when no seats remain', async () => {
    const onBook = vi.fn();
    const user = userEvent.setup();

    render(
      <BookButton event={makeEvent({ seatsAvailable: 0, soldOut: true })} onBook={onBook} />,
    );

    const button = screen.getByRole('button', { name: /sold out/i });

    expect(button).toBeDisabled();
    await user.click(button);
    expect(onBook).not.toHaveBeenCalled();
  });

  it('is disabled and labelled "Started" for events already in progress', async () => {
    const onBook = vi.fn();
    const user = userEvent.setup();

    render(<BookButton event={makeEvent({ started: true })} onBook={onBook} />);

    const button = screen.getByRole('button', { name: /started/i });

    expect(button).toBeDisabled();
    await user.click(button);
    expect(onBook).not.toHaveBeenCalled();
  });
});
