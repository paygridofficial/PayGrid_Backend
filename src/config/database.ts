import mongoose from "mongoose";
import logger from "../utils/logger";
import appSettings from "./environment";

const databaseConnection = async (): Promise<void> => {
    try {
        if (!appSettings.database.databaseUrl) {
            throw new Error("DB_URL is missing or empty after environment loading.");
        }

        await mongoose.connect(appSettings.database.databaseUrl);
        logger.info('Database connected successfully...');
    } catch (error: any) {
        if (error instanceof Error) {
            logger.error("Database connection failed:", {
                message: error.message,
                hasDatabaseUrl: Boolean(appSettings.database.databaseUrl),
                databaseUrlPreview: appSettings.database.databaseUrl
                    ? `${appSettings.database.databaseUrl.slice(0, 18)}...`
                    : "",
            });
            process.exit(1);
        }
    }
};

export default databaseConnection;
