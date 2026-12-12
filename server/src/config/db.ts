import mongoose from 'mongoose';

/** Opens the MongoDB connection used by the API process. */
export async function connectDatabase(uri: string): Promise<void> {
  await mongoose.connect(uri);
}

/** Closes the MongoDB connection (used on shutdown and in tests). */
export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
