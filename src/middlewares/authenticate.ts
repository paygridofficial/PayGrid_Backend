import type { NextFunction, Request, Response } from "express";
import appSettings from "../config/environment";
import { verifyToken } from "../utils/token";
import businessModel from "../models/business.model/registration";

const httpError = (message: string, statusCode: number) => {
  const error = new Error(message) as Error & { statusCode: number };
  error.statusCode = statusCode;
  return error;
};

export const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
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
    const business = await businessModel.findById(payload.id);

    if (!business) {
      return next(httpError("The authenticated business account could not be found.", 401));
    }

    req.user = business;
    next();
  } catch (error) {
    next(error);
  }
};

export default authenticate;