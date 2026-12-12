import { useCallback, useEffect, useState } from 'react';

import { cancelBooking, fetchMyBookings } from '../api/bookings';
import { apiErrorMessage } from '../api/client';
import { BookingRow } from '../components/BookingRow';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { Spinner } from '../components/Spinner';
import { useToast } from '../components/Toast';
import type { BookingView } from '../types';

/** My Bookings: the caller's history with a guarded cancel flow. */
export function BookingsPage() {
  const { showToast } = useToast();

  const [bookings, setBookings] = useState<BookingView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<BookingView | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    let active = true;

    fetchMyBookings()
      .then((result) => {
        if (active) setBookings(result);
      })
      .catch(() => {
        if (active) setError('Could not load bookings. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const confirmCancel = useCallback(async () => {
    if (!pending) return;

    setCancelling(true);

    try {
      const updated = await cancelBooking(pending.id);
      setBookings((current) =>
        current.map((booking) => (booking.id === updated.id ? updated : booking)),
      );
      showToast(`Cancelled your booking for ${updated.eventName}.`);
      setPending(null);
    } catch (failure) {
      setError(apiErrorMessage(failure, 'Could not cancel the booking'));
    } finally {
      setCancelling(false);
    }
  }, [pending, showToast]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-100">My bookings</h1>
        <p className="text-sm text-slate-400">Your tickets, newest first.</p>
      </header>

      {loading ? <Spinner label="Loading bookings" /> : null}

      {!loading && error ? (
        <p
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </p>
      ) : null}

      {!loading && !error && bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          message="Browse upcoming events and book your first ticket."
        />
      ) : null}

      {!loading && !error && bookings.length > 0 ? (
        <ul className="space-y-4">
          {bookings.map((booking) => (
            <li key={booking.id}>
              <BookingRow booking={booking} onCancel={setPending} />
            </li>
          ))}
        </ul>
      ) : null}

      {pending ? (
        <ConfirmDialog
          title="Cancel booking"
          confirmLabel="Yes, cancel"
          cancelLabel="Keep booking"
          busy={cancelling}
          onConfirm={() => void confirmCancel()}
          onDismiss={() => setPending(null)}
        >
          Cancel your ticket(s) for <strong>{pending.eventName}</strong>? Seats return to
          the event immediately.
        </ConfirmDialog>
      ) : null}
    </div>
  );
}
