import { useCallback, useEffect, useState } from 'react';

import { apiErrorMessage } from '../api/client';
import {
  createEvent,
  deleteEvent,
  searchEvents,
  updateEvent,
} from '../api/events';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { EventForm } from '../components/EventForm';
import { Spinner } from '../components/Spinner';
import { useToast } from '../components/Toast';
import type { EventInput, EventView } from '../types';
import { formatDateTime, formatMoney } from '../utils/format';

type FormState = { mode: 'create' } | { mode: 'edit'; event: EventView } | null;

/** Admin console: event table plus create, edit, delete and add-seats flows. */
export function AdminPage() {
  const { showToast } = useToast();

  const [events, setEvents] = useState<EventView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(null);
  const [seatsFor, setSeatsFor] = useState<EventView | null>(null);
  const [pendingDelete, setPendingDelete] = useState<EventView | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    searchEvents({})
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
  }, []);

  const saveEvent = useCallback(
    async (input: EventInput) => {
      if (!form) return;

      if (form.mode === 'create') {
        const created = await createEvent(input);
        setEvents((current) => [...current, created]);
        showToast(`Created ${created.name}.`);
      } else {
        const updated = await updateEvent(form.event.id, input);
        setEvents((current) =>
          current.map((event) => (event.id === updated.id ? updated : event)),
        );
        showToast(`Updated ${updated.name}.`);
      }

      setForm(null);
    },
    [form, showToast],
  );

  const confirmDelete = useCallback(async () => {
    if (!pendingDelete) return;

    setDeleting(true);

    try {
      await deleteEvent(pendingDelete.id);
      setEvents((current) => current.filter((event) => event.id !== pendingDelete.id));
      showToast(`Deleted ${pendingDelete.name}.`);
      setPendingDelete(null);
      setError(null);
    } catch (failure) {
      setError(apiErrorMessage(failure, 'Could not delete the event'));
    } finally {
      setDeleting(false);
    }
  }, [pendingDelete, showToast]);

  const handleSeatsAdded = useCallback(
    (updated: EventView) => {
      setEvents((current) =>
        current.map((event) => (event.id === updated.id ? updated : event)),
      );
      setSeatsFor(null);
      showToast(`${updated.name} now has ${updated.seatsAvailable} seats.`);
    },
    [showToast],
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Admin panel</h1>
          <p className="text-sm text-slate-400">Create and manage events.</p>
        </div>
        <button
          type="button"
          onClick={() => setForm({ mode: 'create' })}
          className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
        >
          New event
        </button>
      </header>

      {loading ? <Spinner label="Loading events" /> : null}

      {!loading && error ? (
        <p
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </p>
      ) : null}

      {!loading && events.length === 0 && !error ? (
        <EmptyState title="No events yet" message="Create your first event to get started." />
      ) : null}

      {!loading && events.length > 0 ? (
        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/70">
          <table className="w-full min-w-[52rem] text-left text-sm">
            <thead className="bg-slate-900 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Event</th>
                <th scope="col" className="px-4 py-3">Code</th>
                <th scope="col" className="px-4 py-3">Venue</th>
                <th scope="col" className="px-4 py-3">When</th>
                <th scope="col" className="px-4 py-3">Price</th>
                <th scope="col" className="px-4 py-3">Seats</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {events.map((event) => (
                <tr key={event.id}>
                  <td className="px-4 py-3 font-medium text-slate-100">{event.name}</td>
                  <td className="px-4 py-3 text-xs font-mono text-slate-500">{event.code}</td>
                  <td className="px-4 py-3 text-slate-400">{event.venue}</td>
                  <td className="px-4 py-3 text-slate-400">{formatDateTime(event.dateTime)}</td>
                  <td className="px-4 py-3 text-slate-300">{formatMoney(event.price)}</td>
                  <td className="px-4 py-3 text-slate-300">
                    {event.seatsAvailable}
                    {event.started ? (
                      <span className="ml-2 rounded-full bg-slate-700 px-2 py-0.5 text-xs text-slate-300">
                        started
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setForm({ mode: 'edit', event })}
                        aria-label={`Edit ${event.name}`}
                        className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-indigo-400 hover:text-indigo-200"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setSeatsFor(event)}
                        aria-label={`Add seats to ${event.name}`}
                        className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-emerald-400 hover:text-emerald-200"
                      >
                        Add seats
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(event)}
                        aria-label={`Delete ${event.name}`}
                        className="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-medium text-rose-300 hover:border-rose-400 hover:bg-rose-500/10"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {form ? (
        <EventForm
          initial={form.mode === 'edit' ? form.event : undefined}
          onSubmit={saveEvent}
          onCancel={() => setForm(null)}
        />
      ) : null}

      {seatsFor ? (
        <AddSeatsModal
          event={seatsFor}
          onClose={() => setSeatsFor(null)}
          onAdded={handleSeatsAdded}
        />
      ) : null}

      {pendingDelete ? (
        <ConfirmDialog
          title="Delete event"
          confirmLabel="Yes, delete"
          cancelLabel="Keep event"
          busy={deleting}
          onConfirm={() => void confirmDelete()}
          onDismiss={() => setPendingDelete(null)}
        >
          Delete <strong>{pendingDelete.name}</strong>? Existing bookings keep their
          snapshot details, but the event cannot be booked again.
        </ConfirmDialog>
      ) : null}
    </div>
  );
}
