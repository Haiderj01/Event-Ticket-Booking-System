import { useState, type FormEvent } from 'react';

import { apiErrorMessage } from '../api/client';
import { addSeats } from '../api/events';
import type { EventView } from '../types';

interface AddSeatsModalProps {
  event: EventView;
  onClose(): void;
  onAdded(event: EventView): void;
}

/** Adds seats to an existing event; the server remains the source of truth. */
export function AddSeatsModal({ event, onClose, onAdded }: AddSeatsModalProps) {
  const [draft, setDraft] = useState('1');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (submitEvent: FormEvent) => {
    submitEvent.preventDefault();
    setError(null);

    const seats = Number(draft);

    if (!Number.isInteger(seats) || seats < 1) {
      setError('Enter a whole number of at least 1.');
      return;
    }

    setSubmitting(true);

    try {
      onAdded(await addSeats(event.id, seats));
    } catch (failure) {
      setError(apiErrorMessage(failure, 'Could not add seats'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-seats-title"
        className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl"
      >
        <h2 id="add-seats-title" className="text-xl font-semibold text-slate-100">
          Add seats
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          {event.name} currently has {event.seatsAvailable} seats available.
        </p>

        <form onSubmit={submit} noValidate className="mt-4 space-y-4">
          <label className="block text-xs font-medium text-slate-400">
            Seats to add
            <input
              type="number"
              min={1}
              step={1}
              value={draft}
              onChange={(changeEvent) => setDraft(changeEvent.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/50"
            />
          </label>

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
              {submitting ? 'Adding…' : 'Add seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
