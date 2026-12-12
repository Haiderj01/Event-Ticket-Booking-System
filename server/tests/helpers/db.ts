import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod: MongoMemoryServer | undefined;

/** Boots an in-memory MongoDB and connects Mongoose to it. */
export async function connectTestDatabase(): Promise<void> {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
}

/** Removes all documents so each test starts from a clean slate. */
export async function clearTestDatabase(): Promise<void> {
  const { collections } = mongoose.connection;

  await Promise.all(
    Object.values(collections).map((collection) => collection.deleteMany({})),
  );
}

/** Drops the database, disconnects Mongoose and stops the server. */
export async function disconnectTestDatabase(): Promise<void> {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();

  if (mongod) {
    await mongod.stop();
    mongod = undefined;
  }
}
