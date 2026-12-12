import mongoose, { Schema, type InferSchemaType } from 'mongoose';

export const EVENT_CATEGORIES = [
  'concert',
  'conference',
  'sports',
  'theatre',
] as const;

const eventSchema = new Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, enum: EVENT_CATEGORIES, required: true },
    dateTime: { type: Date, required: true, index: true },
    price: { type: Number, required: true, min: 0 },
    seatsAvailable: { type: Number, required: true, min: 0 },
  },
  { timestamps: true },
);

export type EventDocument = InferSchemaType<typeof eventSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const EventModel = mongoose.model('Event', eventSchema);
