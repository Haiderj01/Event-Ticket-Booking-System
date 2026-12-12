import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { EventCard } from './EventCard';
import { makeEvent } from '../test/factories';

describe('EventCard', () => {
  it('shows the event details, price and category', () => {
    render(<EventCard event={makeEvent()} onBook={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Jazz Night' })).toBeInTheDocument();
    expect(screen.getByText('Grand Hall')).toBeInTheDocument();
    expect(screen.getByText('concert')).toBeInTheDocument();
    expect(screen.getByText('$50.00')).toBeInTheDocument();
  });

  it('shows a low-seat warning when few seats are left', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 3 })} onBook={vi.fn()} />);

    expect(screen.getByText(/only 3 seats left/i)).toBeInTheDocument();
  });

  it('does not show the warning when plenty of seats remain', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 80 })} onBook={vi.fn()} />);

    expect(screen.queryByText(/seats left/i)).not.toBeInTheDocument();
  });

  it('delegates button state to BookButton', () => {
    render(
      <EventCard
        event={makeEvent({ seatsAvailable: 0, soldOut: true })}
        onBook={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });
});
