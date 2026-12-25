import mongoose from 'mongoose';

/**
 * Runs `fn(session)` inside a MongoDB transaction.
 * If anything throws inside `fn`, all writes using `{ session }` roll back automatically.
 */
export async function runInTransaction(fn) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}