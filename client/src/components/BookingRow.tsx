import type { BookingView } from '../types';
import { formatDateTime, formatMoney } from '../utils/format';

const STATUS_STYLES: Record<BookingView['status'], string> = {
  confirmed: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  cancelled: 'bg-rose-500/15 text-rose-300 ring-rose-500/30',
};

interface BookingRowProps {
  booking: BookingView;
  onCancel(booking: BookingView): void;
}

/** One booking card: snapshot details, status badge and a guarded cancel action. */
export function BookingRow({ booking, onCancel }: BookingRowProps) {
  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg shadow-slate-950/40 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold text-slate-100">{booking.eventName}</h2>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium uppercase tracking-wide ring-1 ${STATUS_STYLES[booking.status]}`}
          >
            {booking.status}
          </span>
        </div>
        <p className="text-sm text-slate-400">{formatDateTime(booking.eventDateTime)}</p>
        <p className="text-sm text-slate-400">
          {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} ·{' '}
          <span className="font-semibold text-slate-200">{formatMoney(booking.totalPrice)}</span>
        </p>
      </div>

      {booking.canCancel ? (
        <button
          type="button"
          onClick={() => onCancel(booking)}
          className="self-start rounded-lg border border-rose-500/40 px-4 py-2 text-sm font-medium text-rose-300 transition hover:border-rose-400 hover:bg-rose-500/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/50 sm:self-auto"
        >
          Cancel booking
        </button>
      ) : null}
    </article>
  );
}
