import type { EventDocument } from '../models/Event';
import { EventModel } from '../models/Event';
import { escapeRegex } from '../utils/escapeRegex';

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

/** AND-combined search filters; every field is optional. */
export interface EventSearchFilters {
  q?: string;
  venue?: string;
  category?: EventCategory;
  dateFrom?: Date;
  dateTo?: Date;
  minPrice?: number;
  maxPrice?: number;
}

/** Data-access contract for events. */
export interface EventRepository {
  create(input: CreateEventInput): Promise<EventRecord>;
  findByCode(code: string): Promise<EventRecord | null>;
  findById(id: string): Promise<EventRecord | null>;
  listUpcoming(now: Date): Promise<EventRecord[]>;
  search(filters: EventSearchFilters): Promise<EventRecord[]>;
  reserveSeats(id: string, tickets: number, now: Date): Promise<EventRecord | null>;
  releaseSeats(id: string, tickets: number): Promise<void>;
  addSeats(id: string, seats: number): Promise<EventRecord | null>;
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

  async search(filters: EventSearchFilters): Promise<EventRecord[]> {
    const query: Record<string, unknown> = {};

    if (filters.q) {
      query.name = { $regex: escapeRegex(filters.q), $options: 'i' };
    }

    if (filters.venue) {
      query.venue = { $regex: escapeRegex(filters.venue), $options: 'i' };
    }

    if (filters.category) {
      query.category = filters.category;
    }

    const dateTime: Record<string, Date> = {};
    if (filters.dateFrom) dateTime.$gte = filters.dateFrom;
    if (filters.dateTo) dateTime.$lte = filters.dateTo;
    if (Object.keys(dateTime).length > 0) query.dateTime = dateTime;

    const price: Record<string, number> = {};
    if (filters.minPrice !== undefined) price.$gte = filters.minPrice;
    if (filters.maxPrice !== undefined) price.$lte = filters.maxPrice;
    if (Object.keys(price).length > 0) query.price = price;

    const events = await EventModel.find(query).sort({ dateTime: 1 });
    return events.map(toRecord);
  }

  /**
   * Atomically reserves seats only when the event is still upcoming and has
   * enough seats. A single conditional update avoids overselling.
   */
  async reserveSeats(
    id: string,
    tickets: number,
    now: Date,
  ): Promise<EventRecord | null> {
    const event = await EventModel.findOneAndUpdate(
      {
        _id: id,
        dateTime: { $gt: now },
        seatsAvailable: { $gte: tickets },
      },
      { $inc: { seatsAvailable: -tickets } },
      { new: true },
    );

    return event ? toRecord(event) : null;
  }

  /** Returns previously reserved seats (compensation or cancellation). */
  async releaseSeats(id: string, tickets: number): Promise<void> {
    await EventModel.updateOne({ _id: id }, { $inc: { seatsAvailable: tickets } });
  }

  /** Atomically increases the seat pool (admin action). */
  async addSeats(id: string, seats: number): Promise<EventRecord | null> {
    const event = await EventModel.findByIdAndUpdate(
      id,
      { $inc: { seatsAvailable: seats } },
      { new: true },
    );

    return event ? toRecord(event) : null;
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
