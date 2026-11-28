import "dotenv/config";
import app from "./app";
import logger from "./utils/logger";
import dotenv from "dotenv";
import databaseConnection from "./config/database";
import appSettings from "./config/environment";

dotenv.config();

const PORT = appSettings.app.port;

const startServer = async () => {
  try {
    await databaseConnection();

    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
    });
  } catch (error) {
    logger.error("Failed to start server", error);
  }
};

startServer();
