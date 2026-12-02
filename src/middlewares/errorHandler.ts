import { type Request, type Response, type NextFunction } from "express";
import jwt from "jsonwebtoken";
import multer from "multer";

type AppErrorShape = Error & {
  statusCode?: number;
  status?: string;
  code?: number | string;
  keyValue?: Record<string, unknown>;
  keyPattern?: Record<string, unknown>;
  errors?: Record<string, { message: string }>;
  path?: string;
  value?: unknown;
};

const errorHandler = (
  error: AppErrorShape,
  req: Request,
  res: Response,
  next: NextFunction
): Response => {
  if (error instanceof jwt.JsonWebTokenError) {
    return res.status(401).json({
      success: false,
      status: "failed",
      message: "Session expired. Login to continue",
      correlationId: req.correlationId,
    });
  }

  if (error instanceof multer.MulterError) {
    const multerError = error as multer.MulterError;
    const messages: Record<string, string> = {
      LIMIT_FILE_SIZE: "File is too large.",
      LIMIT_FILE_COUNT: "Too many files uploaded.",
      LIMIT_UNEXPECTED_FILE: "Unexpected file field or too many files for this field.",
    };

    return res.status(400).json({
      success: false,
      status: "error",
      message: messages[multerError.code] ?? multerError.message,
      correlationId: req.correlationId,
    });
  }

  if (error.code === 11000) {
    const field =
      Object.keys(error.keyValue || error.keyPattern || {})[0] || "field";

    return res.status(409).json({
      success: false,
      status: "error",
      message: `An account with this ${field} already exists.`,
      correlationId: req.correlationId,
    });
  }

  if (error.name === "ValidationError" && error.errors) {
    return res.status(400).json({
      success: false,
      status: "error",
      message: Object.values(error.errors)
        .map((e) => e.message)
        .join(", "),
      correlationId: req.correlationId,
    });
  }

  if (error.name === "CastError") {
    return res.status(400).json({
      success: false,
      status: "error",
      message: `Invalid ${error.path}: ${String(error.value)}`,
      correlationId: req.correlationId,
    });
  }

  const statusCode = error.statusCode || 500;
  const status = error.status || "error";

  return res.status(statusCode).json({
    success: false,
    status,
    message: error.message || "Something went wrong",
    correlationId: req.correlationId,
  });
};

export default errorHandler;
