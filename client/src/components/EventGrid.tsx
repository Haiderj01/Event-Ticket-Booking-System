import type { EventView } from '../types';
import { EventCard } from './EventCard';

interface EventGridProps {
  events: EventView[];
  onBook(event: EventView): void;
}

export function EventGrid({ events, onBook }: EventGridProps) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {events.map((event) => (
        <li key={event.id}>
          <EventCard event={event} onBook={onBook} />
        </li>
      ))}
    </ul>
  );
}
