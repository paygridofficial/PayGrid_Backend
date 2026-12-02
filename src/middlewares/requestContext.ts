import type { NextFunction, Request, Response } from "express";
import { randomUUID } from "crypto";

const requestContextMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const correlationIdHeader = req.header("x-correlation-id");
  const correlationId = correlationIdHeader?.trim() || randomUUID();

  req.correlationId = correlationId;
  res.setHeader("x-correlation-id", correlationId);

  next();
};

export default requestContextMiddleware;
