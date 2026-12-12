import { type Request, type Response, type NextFunction } from "express";
import logger from "../../utils/logger";
import { getParamString } from "../../helper/params";
import validate from "../../middlewares/validation";
import { payoutSchema } from "../../schema/business.schema/payout";
import { payoutService } from "../../services/business.sevice/payout";
import { buildPagination } from "../../helper/pagination";
import { isValidKoraSignature } from "../../helper/kora";
import { IPayoutWebhookPayload } from "../../interface/business.interface/payout";

export const payoutHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const businessId = getParamString(req.user?.id, "id");
    const requestBody = req.body;
    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    const { amount } = validate(requestBody, payoutSchema);
    const result = await payoutService.initializePayout({ businessId, amount });

    return res.status(201).json({
      status: true,
      message: "Payout has been initialized successfully.",
      data: result,
    });
  } catch (error) {
    logger.error("Error occurred while starting payout:", error);
    next(error);
  }
};

export const verifyPayoutHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const reference = req.query.reference;
    if (typeof reference !== "string" || reference.trim().length === 0) {
      throw new Error("Payout reference is required.");
    }

    const result = await payoutService.verifyPayout(reference.trim(), req.user!._id.toString());

    return res.status(200).json({
      status: true,
      message: "Payout verification completed.",
      data: result,
    });
  } catch (error) {
    logger.error("Error occurred while verifying payout:", error);
    next(error);
  }
};

const PAYOUT_EVENTS = new Set(["transfer.success", "transfer.failed"]);

export const getAllPayoutsHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const offset = (page - 1) * limit;

    const { items, total } = await payoutService.getAll(req.user!._id.toString(), {
      status: req.query.status,
      offset,
      limit,
    });

    return res.status(200).json({
      status: true,
      data: items,
      meta: buildPagination({ page, limit, offset }, total),
    });
  } catch (error) {
    logger.error("Error occurred while fetching payouts:", error);
    next(error);
  }
};

export const getOnePayoutHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = getParamString(req.params.id, "id");
    const payout = await payoutService.getOne(id, req.user!._id.toString());

    return res.status(200).json({ status: true, data: payout });
  } catch (error) {
    logger.error("Error occurred while fetching payout:", error);
    next(error);
  }
};
