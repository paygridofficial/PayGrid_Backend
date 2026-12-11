import { type Request, type Response, type NextFunction } from "express";
import validate from "../../middlewares/validation";
import { IConfirmOrder } from "../../interface/client.interface/delivery";
import { deliveryService } from "../../services/client.service/delivery";
import logger from "../../utils/logger";
import { confirmDeliverySchema } from "../../schema/client.schema/delivery";

export const confirmDeliveryHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestBody = req.body;
    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    const validateRequestData = validate(requestBody, confirmDeliverySchema);
    const result = await deliveryService.confirm(validateRequestData as IConfirmOrder);

    return res.status(200).json({
      status: true,
      message: "Delivery confirmed. Payment has been released to the vendor.",
      data: result,
    });
  } catch (error) {
    logger.error("Error occurred while confirming delivery:", error);
    next(error);
  }
};
