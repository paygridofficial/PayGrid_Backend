import { connectRedis, redis } from "../config/redis";
import logger from "./logger";

async function main() {
  await connectRedis();
  await redis.set("test", "Redis is connected successfully...", { EX: 60 });
  logger.info(await redis.get("test"));
  await redis.quit();
}

export default main;
