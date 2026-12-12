import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SearchFilters } from './SearchFilters';

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="search">{location.search}</output>;
}

function renderFilters(initialEntry = '/') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <SearchFilters />
      <LocationProbe />
    </MemoryRouter>,
  );
}

function search(): string {
  return screen.getByTestId('search').textContent ?? '';
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('SearchFilters', () => {
  it('debounces the name input into the query string', () => {
    renderFilters();

    fireEvent.change(screen.getByLabelText(/event name/i), {
      target: { value: 'jazz' },
    });

    expect(search()).not.toContain('q=');

    act(() => vi.advanceTimersByTime(300));

    expect(search()).toContain('q=jazz');
  });

  it('writes non-text filters immediately', () => {
    renderFilters();

    fireEvent.change(screen.getByLabelText(/category/i), {
      target: { value: 'concert' },
    });
    fireEvent.change(screen.getByLabelText(/date from/i), {
      target: { value: '2027-01-01' },
    });
    fireEvent.change(screen.getByLabelText(/min price/i), {
      target: { value: '20' },
    });

    expect(search()).toContain('category=concert');
    expect(search()).toContain('dateFrom=2027-01-01');
    expect(search()).toContain('minPrice=20');
  });

  it('restores filter values from the URL', () => {
    renderFilters('/?q=jazz&venue=arena&category=concert');

    expect(screen.getByLabelText(/event name/i)).toHaveValue('jazz');
    expect(screen.getByLabelText(/venue/i)).toHaveValue('arena');
    expect(screen.getByLabelText(/category/i)).toHaveValue('concert');
  });

  it('clears every filter', () => {
    renderFilters('/?q=jazz&category=concert&minPrice=20');

    fireEvent.click(screen.getByRole('button', { name: /clear filters/i }));

    expect(search()).toBe('');
    expect(screen.getByLabelText(/event name/i)).toHaveValue('');
    expect(screen.getByLabelText(/category/i)).toHaveValue('');
  });
});
