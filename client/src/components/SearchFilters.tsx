import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import type { EventCategory } from '../types';

const CATEGORIES: EventCategory[] = ['concert', 'conference', 'sports', 'theatre'];

const TEXT_FIELDS = ['q', 'venue'] as const;
type TextField = (typeof TEXT_FIELDS)[number];

const DEBOUNCE_MS = 300;

function initialText(params: URLSearchParams): Record<TextField, string> {
  return {
    q: params.get('q') ?? '',
    venue: params.get('venue') ?? '',
  };
}

/** Filter bar whose state lives in the URL query string. */
export function SearchFilters() {
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState<Record<TextField, string>>(() =>
    initialText(params),
  );

  const setParam = useCallback(
    (name: string, value: string) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (value) next.set(name, value);
          else next.delete(name);
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  // Text inputs are debounced so typing does not fire a request per keystroke.
  useEffect(() => {
    const handle = window.setTimeout(() => {
      TEXT_FIELDS.forEach((field) => {
        if ((params.get(field) ?? '') !== text[field]) {
          setParam(field, text[field]);
        }
      });
    }, DEBOUNCE_MS);

    return () => window.clearTimeout(handle);
  }, [text, params, setParam]);

  const clearFilters = () => {
    setText({ q: '', venue: '' });
    setParams(new URLSearchParams(), { replace: true });
  };

  const inputClass =
    'w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/50';

  const updateText = (field: TextField, value: string) => {
    setText((current) => ({ ...current, [field]: value }));
  };

  return (
    <section
      aria-label="Event filters"
      className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs font-medium text-slate-400">
          Event name
          <input
            type="search"
            className={`mt-1 ${inputClass}`}
            value={text.q}
            onChange={(event) => updateText('q', event.target.value)}
            placeholder="Jazz, conference…"
          />
        </label>

        <label className="text-xs font-medium text-slate-400">
          Venue
          <input
            type="search"
            className={`mt-1 ${inputClass}`}
            value={text.venue}
            onChange={(event) => updateText('venue', event.target.value)}
            placeholder="Grand Hall"
          />
        </label>

        <label className="text-xs font-medium text-slate-400">
          Category
          <select
            className={`mt-1 ${inputClass}`}
            value={params.get('category') ?? ''}
            onChange={(event) => setParam('category', event.target.value)}
          >
            <option value="">All categories</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs font-medium text-slate-400">
            Date from
            <input
              type="date"
              className={`mt-1 ${inputClass}`}
              value={params.get('dateFrom') ?? ''}
              onChange={(event) => setParam('dateFrom', event.target.value)}
            />
          </label>
          <label className="text-xs font-medium text-slate-400">
            Date to
            <input
              type="date"
              className={`mt-1 ${inputClass}`}
              value={params.get('dateTo') ?? ''}
              onChange={(event) => setParam('dateTo', event.target.value)}
            />
          </label>
        </div>

        <label className="text-xs font-medium text-slate-400">
          Min price
          <input
            type="number"
            min={0}
            className={`mt-1 ${inputClass}`}
            value={params.get('minPrice') ?? ''}
            onChange={(event) => setParam('minPrice', event.target.value)}
            placeholder="0"
          />
        </label>

        <label className="text-xs font-medium text-slate-400">
          Max price
          <input
            type="number"
            min={0}
            className={`mt-1 ${inputClass}`}
            value={params.get('maxPrice') ?? ''}
            onChange={(event) => setParam('maxPrice', event.target.value)}
            placeholder="500"
          />
        </label>

        <div className="flex items-end sm:col-span-2 lg:col-span-2 lg:justify-end">
          <button
            type="button"
            onClick={clearFilters}
            className="w-full rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-slate-500 hover:text-slate-100 sm:w-auto"
          >
            Clear filters
          </button>
        </div>
      </div>
    </section>
  );
}
