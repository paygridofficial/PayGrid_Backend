"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteCachedData = exports.setCachedData = exports.getCachedData = exports.connectRedis = exports.redis = void 0;
require("dotenv/config");
const redis_1 = require("redis");
const logger_1 = __importDefault(require("../utils/logger"));
exports.redis = (0, redis_1.createClient)({ url: process.env.REDIS_URL });
exports.redis.on("error", (err) => logger_1.default.error("Redis error:", err));
let connecting = null;
const connectRedis = async () => {
    if (exports.redis.isOpen)
        return;
    if (!connecting) {
        connecting = exports.redis.connect().finally(() => {
            connecting = null;
        });
    }
    await connecting;
};
exports.connectRedis = connectRedis;
const getCachedData = async (key) => {
    try {
        await (0, exports.connectRedis)();
        const data = await exports.redis.get(key);
        return data ? JSON.parse(data) : null;
    }
    catch (err) {
        logger_1.default.error("Redis get failed:", err);
        return null;
    }
};
exports.getCachedData = getCachedData;
const setCachedData = async (key, value, ttlSeconds) => {
    try {
        await (0, exports.connectRedis)();
        const str = JSON.stringify(value);
        return ttlSeconds
            ? await exports.redis.set(key, str, { EX: ttlSeconds })
            : await exports.redis.set(key, str);
    }
    catch (err) {
        logger_1.default.error("Redis set failed:", err);
        return null;
    }
};
exports.setCachedData = setCachedData;
const deleteCachedData = async (key) => {
    try {
        await (0, exports.connectRedis)();
        return await exports.redis.del(key);
    }
    catch (err) {
        logger_1.default.error("Redis delete failed:", err);
        return 0;
    }
};
exports.deleteCachedData = deleteCachedData;
