import mongoose, { Schema, type InferSchemaType } from 'mongoose';

export const BOOKING_STATUSES = ['confirmed', 'cancelled'] as const;

const bookingSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  event: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  eventName: { type: String, required: true },
  eventDateTime: { type: Date, required: true },
  tickets: { type: Number, required: true, min: 1 },
  totalPrice: { type: Number, required: true, min: 0 },
  bookedAt: { type: Date, required: true },
  status: {
    type: String,
    enum: BOOKING_STATUSES,
    default: 'confirmed',
    required: true,
  },
  cancelledAt: { type: Date },
});

export type BookingDocument = InferSchemaType<typeof bookingSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const BookingModel = mongoose.model('Booking', bookingSchema);
