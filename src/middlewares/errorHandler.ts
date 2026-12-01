import { type Request, type Response, type NextFunction } from "express";
import jwt from "jsonwebtoken";

type AppErrorShape = Error & {
  statusCode?: number;
  status?: string;
  code?: number;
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
    });
  }

  // Duplicate key (e.g. email already registered)
  if (error.code === 11000) {
    const field =
      Object.keys(error.keyValue || error.keyPattern || {})[0] || "field";

    return res.status(409).json({
      success: false,
      status: "error",
      message: `An account with this ${field} already exists.`,
    });
  }

  // Mongoose validation errors
  if (error.name === "ValidationError" && error.errors) {
    return res.status(400).json({
      success: false,
      status: "error",
      message: Object.values(error.errors)
        .map((e) => e.message)
        .join(", "),
    });
  }

  // Invalid ObjectId or wrong type
  if (error.name === "CastError") {
    return res.status(400).json({
      success: false,
      status: "error",
      message: `Invalid ${error.path}: ${String(error.value)}`,
    });
  }

  const statusCode = error.statusCode || 500;
  const status = error.status || "error";

  return res.status(statusCode).json({
    success: false,
    status,
    message: error.message || "Something went wrong",
  });
};

export default errorHandler;