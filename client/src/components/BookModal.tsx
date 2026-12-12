import { useState, type FormEvent } from 'react';

import { apiErrorMessage } from '../api/client';
import { bookEvent } from '../api/events';
import type { BookingView, EventView } from '../types';
import { formatDateTime, formatMoney } from '../utils/format';

interface BookModalProps {
  event: EventView;
  onClose(): void;
  onBooked(booking: BookingView): void;
}

/** Ticket picker with bounded quantity and a live server-priced total. */
export function BookModal({ event, onClose, onBooked }: BookModalProps) {
  // The input keeps its own draft so clearing it does not snap back to 1 while typing.
  const [draft, setDraft] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const maxTickets = Math.max(event.seatsAvailable, 1);

  const clamp = (value: number) => Math.min(Math.max(value, 1), maxTickets);

  const tickets = draft === '' ? 1 : clamp(Number.parseInt(draft, 10) || 1);
  const total = Math.round((event.price * tickets + Number.EPSILON) * 100) / 100;

  const setQuantity = (raw: string) => {
    if (raw === '') {
      setDraft('');
      return;
    }

    setDraft(String(clamp(Number.parseInt(raw, 10) || 1)));
  };

  const submit = async (submitEvent: FormEvent) => {
    submitEvent.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      onBooked(await bookEvent(event.id, tickets));
    } catch (failure) {
      setError(apiErrorMessage(failure, 'Could not complete the booking'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-modal-title"
        className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl"
      >
        <h2 id="book-modal-title" className="text-xl font-semibold text-slate-100">
          {event.name}
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          {event.venue} · {formatDateTime(event.dateTime)}
        </p>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="ticket-quantity"
              className="text-xs font-medium uppercase tracking-wide text-slate-400"
            >
              Tickets
            </label>
            <div className="mt-1 flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity(String(tickets - 1))}
                disabled={tickets <= 1}
                className="h-10 w-10 rounded-lg border border-slate-700 text-lg text-slate-200 disabled:opacity-40"
              >
                −
              </button>
              <input
                id="ticket-quantity"
                type="number"
                min={1}
                max={maxTickets}
                value={draft}
                onChange={(changeEvent) => setQuantity(changeEvent.target.value)}
                className="h-10 w-20 rounded-lg border border-slate-700 bg-slate-950 text-center text-slate-100 focus:border-indigo-400 focus:outline-none"
              />
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity(String(tickets + 1))}
                disabled={tickets >= maxTickets}
                className="h-10 w-10 rounded-lg border border-slate-700 text-lg text-slate-200 disabled:opacity-40"
              >
                +
              </button>
              <span className="ml-auto text-xs text-slate-500">
                {event.seatsAvailable} seats available
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-950/60 px-4 py-3">
            <span className="text-sm text-slate-400">Total</span>
            <span className="text-xl font-bold text-slate-100">{formatMoney(total)}</span>
          </div>

          {error ? (
            <p role="alert" className="text-sm text-rose-400">
              {error}
            </p>
          ) : null}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:border-slate-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-60"
            >
              {submitting ? 'Booking…' : 'Confirm booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
