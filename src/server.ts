import "dotenv/config";
import app from "./app";
import logger from "./utils/logger";
import databaseConnection from "./config/database";
import appSettings from "./config/environment";
import main from "./utils/redis";
import { startOverviewRefresh } from "./services/business.sevice/overview";

const PORT = appSettings.app.port;

const startServer = async () => {
  try {
    await databaseConnection();
    await main();

    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      startOverviewRefresh();
    });
  } catch (error) {
    logger.error("Failed to start server", error);
    process.exit(1);
  }
};

startServer();
