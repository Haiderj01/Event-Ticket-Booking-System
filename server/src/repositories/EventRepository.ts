import type { EventDocument } from '../models/Event';
import { EventModel } from '../models/Event';

export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre';

/** Persistence-agnostic representation of an event. */
export interface EventRecord {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  price: number;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateEventInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  price: number;
  seatsAvailable: number;
}

export type UpdateEventInput = Partial<CreateEventInput>;

/** Data-access contract for events. */
export interface EventRepository {
  create(input: CreateEventInput): Promise<EventRecord>;
  findByCode(code: string): Promise<EventRecord | null>;
  findById(id: string): Promise<EventRecord | null>;
  listUpcoming(now: Date): Promise<EventRecord[]>;
  update(id: string, changes: UpdateEventInput): Promise<EventRecord | null>;
  delete(id: string): Promise<boolean>;
}

function toRecord(event: EventDocument): EventRecord {
  return {
    id: event._id.toString(),
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category as EventCategory,
    dateTime: event.dateTime,
    price: event.price,
    seatsAvailable: event.seatsAvailable,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

/** Mongoose implementation of {@link EventRepository}. */
export class MongooseEventRepository implements EventRepository {
  async create(input: CreateEventInput): Promise<EventRecord> {
    const event = await EventModel.create(input);
    return toRecord(event);
  }

  async findByCode(code: string): Promise<EventRecord | null> {
    const event = await EventModel.findOne({ code });
    return event ? toRecord(event) : null;
  }

  async findById(id: string): Promise<EventRecord | null> {
    const event = await EventModel.findById(id);
    return event ? toRecord(event) : null;
  }

  async listUpcoming(now: Date): Promise<EventRecord[]> {
    const events = await EventModel.find({ dateTime: { $gt: now } }).sort({
      dateTime: 1,
    });
    return events.map(toRecord);
  }

  async update(id: string, changes: UpdateEventInput): Promise<EventRecord | null> {
    const event = await EventModel.findByIdAndUpdate(
      id,
      { $set: changes },
      { new: true, runValidators: true },
    );
    return event ? toRecord(event) : null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await EventModel.deleteOne({ _id: id });
    return result.deletedCount === 1;
  }
}
