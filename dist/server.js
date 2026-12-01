"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const app_1 = __importDefault(require("./app"));
const logger_1 = __importDefault(require("./utils/logger"));
const database_1 = __importDefault(require("./config/database"));
const environment_1 = __importDefault(require("./config/environment"));
const redis_1 = __importDefault(require("./utils/redis"));
const PORT = environment_1.default.app.port;
const startServer = async () => {
    try {
        await (0, database_1.default)();
        await (0, redis_1.default)();
        app_1.default.listen(PORT, () => {
            logger_1.default.info(`Server running on port ${PORT}`);
        });
    }
    catch (error) {
        logger_1.default.error("Failed to start server", error);
        process.exit(1);
    }
};
startServer();
