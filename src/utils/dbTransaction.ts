import mongoose, { ClientSession } from "mongoose";
import logger from "./logger";

const isTransactionUnsupported = (error: unknown): boolean => {
  const e = error as { code?: number; message?: string };
  return e?.code === 20 || /replica set|Transaction numbers/i.test(e?.message ?? "");
};

export const runInTransaction = async <T>(work: (session?: ClientSession) => Promise<T>): Promise<T> => {
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error) {
    if (isTransactionUnsupported(error) && process.env.NODE_ENV !== "production") {
      logger.warn("MongoDB transactions are not supported here (no replica set). Running without one.");
      return work(undefined);
    }
    throw error;
  } finally {
    await session.endSession();
  }
};
