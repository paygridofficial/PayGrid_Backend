import "dotenv/config";
import { createClient } from "redis";
import logger from "../utils/logger";

export const redis = createClient({ url: process.env.REDIS_URL });
redis.on("error", (err) => logger.error("Redis error:", err));

let connecting: Promise<unknown> | null = null;

export const connectRedis = async () => {
  if (redis.isOpen) return;
  if (!connecting) {
    connecting = redis.connect().finally(() => {
      connecting = null;
    });
  }
  await connecting;
};

export const getCachedData = async (key: string) => {
  try {
    await connectRedis();
    const data = await redis.get(key);
    return data ? JSON.parse(data) : null;
  } catch (err) {
    logger.error("Redis get failed:", err);
    return null;
  }
};

export const setCachedData = async (
  key: string,
  value: unknown,
  ttlSeconds?: number,
) => {
  try {
    await connectRedis();
    const str = JSON.stringify(value);
    return ttlSeconds
      ? await redis.set(key, str, { EX: ttlSeconds })
      : await redis.set(key, str);
  } catch (err) {
    logger.error("Redis set failed:", err);
    return null;
  }
};

export const setCachedDataIfAbsent = async (
  key: string,
  value: unknown,
  ttlSeconds: number,
): Promise<boolean> => {
  try {
    await connectRedis();
    const result = await redis.set(key, JSON.stringify(value), { EX: ttlSeconds, NX: true });
    return result === "OK";
  } catch (err) {
    logger.error("Redis set failed:", err);
    return false;
  }
};

export const getCachedTtl = async (key: string): Promise<number> => {
  try {
    await connectRedis();
    const ttl = await redis.ttl(key);
    return Math.max(ttl, 0);
  } catch (err) {
    logger.error("Redis ttl failed:", err);
    return 0;
  }
};

export const deleteCachedData = async (key: string) => {
  try {
    await connectRedis();
    return await redis.del(key);
  } catch (err) {
    logger.error("Redis delete failed:", err);
    return 0;
  }
};
