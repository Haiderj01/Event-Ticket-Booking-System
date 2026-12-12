import type { EventView } from '../types';

/** Price and availability decide the call-to-action text. */
export function bookButtonLabel(event: EventView): string {
  if (event.started) return 'Started';
  if (event.soldOut || event.seatsAvailable === 0) return 'Sold out';
  return 'Book tickets';
}

interface BookButtonProps {
  event: EventView;
  onBook(event: EventView): void;
}

export function BookButton({ event, onBook }: BookButtonProps) {
  const disabled = event.started || event.soldOut || event.seatsAvailable === 0;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onBook(event)}
      className="rounded-lg bg-indigo-500 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
    >
      {bookButtonLabel(event)}
    </button>
  );
}
