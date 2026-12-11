
import type { NextFunction, Request, Response } from "express";
import appSettings from "../config/environment";
import { verifyToken } from "../utils/token";
import businessModel from "../models/auth.model/auth";
import adminModel from "../models/auth.model/admin";

const httpError = (message: string, statusCode: number) => {
  const error = new Error(message) as Error & { statusCode: number };
  error.statusCode = statusCode;
  return error;
};

export const authenticate = async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
  const authorizationHeader = req.header("authorization");

  if (!authorizationHeader || !authorizationHeader.startsWith("Bearer ")) {
    return next(httpError("A valid Bearer token is required.", 401));
  }

  if (!appSettings.auth.jwtKey) {
    return next(httpError("Authentication is not configured.", 500));
  }

  const token = authorizationHeader.slice(7).trim();

  try {
    const payload = verifyToken(token);

    const [business, admin] = await Promise.all([
      businessModel.findById(payload.id),
      adminModel.findById(payload.id)
    ]);

    const user = business || admin;
    if (!user) return next(httpError("The authenticated account could not be found.", 401));
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

export const authorize = (role: string) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(httpError("Authentication is required.", 401));
    }

    if (req.user.role !== role) {
      return next(httpError("You are not authorized to access this resource.", 403));
    }

    next();
  };
};

export default authenticate;
