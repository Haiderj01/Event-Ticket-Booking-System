import type { EventView } from '../types';
import { formatDateTime, formatMoney } from '../utils/format';
import { BookButton } from './BookButton';

const CATEGORY_STYLES: Record<EventView['category'], string> = {
  concert: 'bg-fuchsia-500/15 text-fuchsia-300 ring-fuchsia-500/30',
  conference: 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
  sports: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  theatre: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
};

interface EventCardProps {
  event: EventView;
  onBook(event: EventView): void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const lowSeats = event.seatsAvailable > 0 && event.seatsAvailable <= 10;

  return (
    <article className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg shadow-slate-950/40 transition hover:-translate-y-0.5 hover:border-indigo-500/50">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-medium uppercase tracking-wide ring-1 ${CATEGORY_STYLES[event.category]}`}
          >
            {event.category}
          </span>
          <span className="text-xs font-mono text-slate-500">{event.code}</span>
        </div>

        <h2 className="text-lg font-semibold text-slate-100">{event.name}</h2>

        <p className="text-sm text-slate-400">
          <span aria-hidden="true">📍</span> {event.venue}
        </p>
        <p className="text-sm text-slate-400">
          <span aria-hidden="true">🗓</span> {formatDateTime(event.dateTime)}
        </p>
      </div>

      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xl font-bold text-slate-100">{formatMoney(event.price)}</p>
          {lowSeats ? (
            <p className="mt-1 text-xs font-medium text-amber-300">
              Only {event.seatsAvailable} seats left!
            </p>
          ) : (
            <p className="mt-1 text-xs text-slate-500">
              {event.seatsAvailable} seats available
            </p>
          )}
        </div>
        <BookButton event={event} onBook={onBook} />
      </div>
    </article>
  );
}
