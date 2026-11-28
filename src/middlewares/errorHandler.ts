import { type Request, type Response, type NextFunction } from "express";
import jwt from "jsonwebtoken";

const errorHandler = (
  error: Error & { statusCode?: number; status?: string },
  req: Request,
  res: Response,
  next: NextFunction
): Response => {
  const statusCode = error.statusCode || 500;
  const status = error.status || "error";

  if (error instanceof jwt.JsonWebTokenError) {
    return res.status(401).json({
      success: false,
      status: "failed",
      message: "Session expired. Login to continue"
    });
  }

  return res.status(statusCode).json({
    success: false,
    status,
    message: error.message || "Something went wrong"
  });
};

export default errorHandler;
