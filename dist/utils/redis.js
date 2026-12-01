"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const redis_1 = require("../config/redis");
const logger_1 = __importDefault(require("./logger"));
async function main() {
    await (0, redis_1.connectRedis)();
    await redis_1.redis.set("test", "Redis is connected successfully...", { EX: 60 });
    logger_1.default.info(await redis_1.redis.get("test"));
    await redis_1.redis.quit();
}
exports.default = main;
