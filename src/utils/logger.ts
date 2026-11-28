import winston, { format } from "winston";

const logger = winston.createLogger({
  level: process.env.NODE_ENV === "production" ? "info" : "debug",

  format: format.combine(
    format.timestamp(),
    format.colorize(),
    format.errors({ stack: true }),
    format.printf(({ timestamp, level, message, ...meta }) => {
      const metadata = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : "";
      return `[${timestamp}] ${level}: ${message}${metadata}`;
    })
  ),

  transports: [
    new winston.transports.Console(),
    ...(process.env.NODE_ENV === "production"
      ? [
        new winston.transports.File({
          filename: "error.log",
          level: "error",
        }),
        new winston.transports.File({
          filename: "combined.log",
        }),
      ]
      : []),
  ],
});

export default logger;
