import { type Request, type Response, type NextFunction } from "express";
import logger from "../utils/logger";
import { getCachedOverview } from "../services/business.sevice/overview";
import { getParamString } from "../services/business.sevice/params";

export const loadOverview = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const businessId = getParamString(req.user?.id, "id");
    res.locals.overview = await getCachedOverview(businessId);
    next();
  } catch (error) {
    logger.error("Error occurred while loading overview:", error);
    next(error);
  }
};