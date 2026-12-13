import { useState, type FormEvent } from 'react';

import { apiErrorCode, apiErrorMessage } from '../api/client';
import type { EventInput, EventView } from '../types';

const CATEGORIES: EventInput['category'][] = ['concert', 'conference', 'sports', 'theatre'];

type FieldErrors = Partial<Record<keyof EventInput, string>>;

/** Converts an ISO timestamp into the `datetime-local` input format (local time). */
export function toDateTimeLocal(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, '0');

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

function validate(draft: {
  code: string;
  name: string;
  venue: string;
  category: EventInput['category'];
  dateTime: string;
  price: string;
  seatsAvailable: string;
}): { errors: FieldErrors; input: EventInput | null } {
  const errors: FieldErrors = {};

  if (!draft.code.trim()) errors.code = 'Event code is required';
  if (!draft.name.trim()) errors.name = 'Name is required';
  if (!draft.venue.trim()) errors.venue = 'Venue is required';
  if (!draft.dateTime) errors.dateTime = 'Date and time is required';

  const price = Number(draft.price);
  if (!Number.isFinite(price) || price < 0) errors.price = 'Price must be zero or more';

  const seatsAvailable = Number(draft.seatsAvailable);
  if (!Number.isInteger(seatsAvailable) || seatsAvailable < 0) {
    errors.seatsAvailable = 'Seats must be a whole number of 0 or more';
  }

  if (Object.keys(errors).length > 0) {
    return { errors, input: null };
  }

  return {
    errors,
    input: {
      code: draft.code.trim(),
      name: draft.name.trim(),
      venue: draft.venue.trim(),
      category: draft.category,
      dateTime: new Date(draft.dateTime).toISOString(),
      price,
      seatsAvailable,
    },
  };
}

interface EventFormProps {
  initial?: EventView;
  onSubmit(input: EventInput): Promise<void>;
  onCancel(): void;
}

/** Create/edit form with the same rules as the server plus inline API errors. */
export function EventForm({ initial, onSubmit, onCancel }: EventFormProps) {
  const [draft, setDraft] = useState({
    code: initial?.code ?? '',
    name: initial?.name ?? '',
    venue: initial?.venue ?? '',
    category: initial?.category ?? ('concert' as EventInput['category']),
    dateTime: initial ? toDateTimeLocal(initial.dateTime) : '',
    price: initial ? String(initial.price) : '0',
    seatsAvailable: initial ? String(initial.seatsAvailable) : '0',
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const update = (field: keyof typeof draft, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const submit = async (submitEvent: FormEvent) => {
    submitEvent.preventDefault();

    const { errors: nextErrors, input } = validate(draft);
    setErrors(nextErrors);

    if (!input) return;

    setSubmitting(true);

    try {
      await onSubmit(input);
    } catch (failure) {
      if (apiErrorCode(failure) === 'DUPLICATE_EVENT_CODE') {
        setErrors({ code: apiErrorMessage(failure, 'Event code already exists') });
      } else {
        setErrors({ code: apiErrorMessage(failure, 'Could not save the event') });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (field: keyof EventInput) =>
    `mt-1 w-full rounded-lg border bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus-visible:ring-2 ${
      errors[field]
        ? 'border-rose-500 focus-visible:ring-rose-400/50'
        : 'border-slate-700 focus:border-indigo-400 focus-visible:ring-indigo-400/50'
    }`;

  const invalid = (field: keyof EventInput) => (errors[field] ? true : undefined);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-slate-950/80 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-form-title"
        className="my-8 w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl"
      >
        <h2 id="event-form-title" className="text-xl font-semibold text-slate-100">
          {initial ? 'Edit event' : 'New event'}
        </h2>

        <form onSubmit={submit} noValidate className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-medium text-slate-400">
            Event code
            <input
              className={inputClass('code')}
              value={draft.code}
              onChange={(event) => update('code', event.target.value)}
              aria-invalid={invalid('code')}
            />
          </label>

          <label className="text-xs font-medium text-slate-400">
            Name
            <input
              className={inputClass('name')}
              value={draft.name}
              onChange={(event) => update('name', event.target.value)}
              aria-invalid={invalid('name')}
            />
          </label>

          <label className="text-xs font-medium text-slate-400">
            Venue
            <input
              className={inputClass('venue')}
              value={draft.venue}
              onChange={(event) => update('venue', event.target.value)}
              aria-invalid={invalid('venue')}
            />
          </label>

          <label className="text-xs font-medium text-slate-400">
            Category
            <select
              className={inputClass('category')}
              value={draft.category}
              onChange={(event) => update('category', event.target.value)}
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-medium text-slate-400">
            Date and time
            <input
              type="datetime-local"
              className={inputClass('dateTime')}
              value={draft.dateTime}
              onChange={(event) => update('dateTime', event.target.value)}
              aria-invalid={invalid('dateTime')}
            />
          </label>

          <label className="text-xs font-medium text-slate-400">
            Price
            <input
              type="number"
              min={0}
              step="0.01"
              className={inputClass('price')}
              value={draft.price}
              onChange={(event) => update('price', event.target.value)}
              aria-invalid={invalid('price')}
            />
          </label>

          <label className="text-xs font-medium text-slate-400">
            Seats available
            <input
              type="number"
              min={0}
              step={1}
              className={inputClass('seatsAvailable')}
              value={draft.seatsAvailable}
              onChange={(event) => update('seatsAvailable', event.target.value)}
              aria-invalid={invalid('seatsAvailable')}
            />
          </label>

          <div className="sm:col-span-2">
            {Object.entries(errors).map(([field, message]) => (
              <p key={field} role="alert" className="text-sm text-rose-400">
                {message}
              </p>
            ))}
          </div>

          <div className="flex justify-end gap-2 sm:col-span-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:border-slate-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-60"
            >
              {submitting ? 'Saving…' : 'Save event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
