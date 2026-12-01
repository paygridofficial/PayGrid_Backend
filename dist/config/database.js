"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const logger_1 = __importDefault(require("../utils/logger"));
const environment_1 = __importDefault(require("./environment"));
const databaseConnection = async () => {
    try {
        if (!environment_1.default.database.databaseUrl) {
            throw new Error("DB_URL is missing or empty after environment loading.");
        }
        await mongoose_1.default.connect(environment_1.default.database.databaseUrl);
        logger_1.default.info('Database connected successfully...');
    }
    catch (error) {
        if (error instanceof Error) {
            logger_1.default.error("Database connection failed:", {
                message: error.message,
                hasDatabaseUrl: Boolean(environment_1.default.database.databaseUrl),
                databaseUrlPreview: environment_1.default.database.databaseUrl
                    ? `${environment_1.default.database.databaseUrl.slice(0, 18)}...`
                    : "",
            });
            process.exit(1);
        }
    }
};
exports.default = databaseConnection;
