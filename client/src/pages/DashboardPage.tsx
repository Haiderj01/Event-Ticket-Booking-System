import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';

import { fetchUpcomingEvents, searchEvents } from '../api/events';
import { BookModal } from '../components/BookModal';
import { EmptyState } from '../components/EmptyState';
import { EventGrid } from '../components/EventGrid';
import { SearchFilters } from '../components/SearchFilters';
import { Spinner } from '../components/Spinner';
import { useToast } from '../components/Toast';
import type { BookingView, EventView, SearchFilters as Filters } from '../types';

/** Turns the URL query string into API filters, ignoring empty values. */
function filtersFromParams(params: URLSearchParams): Filters {
  const filters: Filters = {};

  const q = params.get('q');
  const venue = params.get('venue');
  const category = params.get('category');
  const dateFrom = params.get('dateFrom');
  const dateTo = params.get('dateTo');
  const minPrice = params.get('minPrice');
  const maxPrice = params.get('maxPrice');

  if (q) filters.q = q;
  if (venue) filters.venue = venue;
  if (category) filters.category = category as Filters['category'];
  if (dateFrom) filters.dateFrom = dateFrom;
  if (dateTo) filters.dateTo = dateTo;
  if (minPrice) filters.minPrice = minPrice;
  if (maxPrice) filters.maxPrice = maxPrice;

  return filters;
}

/** Dashboard: upcoming events plus search, with a booking flow per card. */
export function DashboardPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const { showToast } = useToast();

  const [events, setEvents] = useState<EventView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<EventView | null>(null);

  const filters = useMemo(() => filtersFromParams(params), [params]);
  const hasFilters = Object.keys(filters).length > 0;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const load = hasFilters ? searchEvents(filters) : fetchUpcomingEvents();

    load
      .then((result) => {
        if (active) setEvents(result);
      })
      .catch(() => {
        if (active) setError('Could not load events. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters, hasFilters]);

  const handleBooked = useCallback(
    (booking: BookingView) => {
      setSelected(null);
      setEvents((current) =>
        current.map((event) =>
          event.id === booking.event
            ? {
                ...event,
                seatsAvailable: Math.max(event.seatsAvailable - booking.tickets, 0),
                soldOut: event.seatsAvailable - booking.tickets <= 0,
              }
            : event,
        ),
      );
      showToast(`Booked ${booking.tickets} ticket(s) for ${booking.eventName}.`);
    },
    [showToast],
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Upcoming events</h1>
          <p className="text-sm text-slate-400">Find something worth going out for.</p>
        </div>
      </header>

      <SearchFilters />

      {location.state && typeof location.state === 'object' && 'notice' in location.state ? (
        <p role="status" className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          {String((location.state as { notice: unknown }).notice)}
        </p>
      ) : null}

      {loading ? <Spinner label="Loading events" /> : null}

      {!loading && error ? (
        <p role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </p>
      ) : null}

      {!loading && !error && events.length === 0 ? (
        <EmptyState
          title="No events found"
          message={
            hasFilters
              ? 'Try adjusting or clearing your filters.'
              : 'There are no upcoming events yet. Check back soon.'
          }
        />
      ) : null}

      {!loading && !error && events.length > 0 ? (
        <EventGrid events={events} onBook={setSelected} />
      ) : null}

      {selected ? (
        <BookModal
          event={selected}
          onClose={() => setSelected(null)}
          onBooked={handleBooked}
        />
      ) : null}
    </div>
  );
}
