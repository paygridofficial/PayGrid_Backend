import { type Request, type Response, type NextFunction } from "express";
import { paymentLinkService } from "../../services/business.sevice/paymentLink";
import { createLinkSchema, payLinkSchema } from "../../schema/business.schema/transaction";
import { getParamString } from "../../helper/params";
import validate from "../../middlewares/validation";
import logger from "../../utils/logger";
import { IPaymentVerifyRequest, IPaymentWebhookPayload } from "../../interface/business.interface/transaction";
import { transactionService } from "../../services/business.sevice/transaction";
import { paymentService } from "../../services/business.sevice/payment";

const getReference = (req: Request): string => {
  const ref = req.query.ref;
  if (typeof ref !== "string" || ref.trim().length === 0) throw new Error("Payment reference is required.");
  return ref;
};

export const createTransactionLinkHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const businessId = getParamString(req.user?.id, "id");
    const requestBody = req.body;
    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    const validateRequestData = validate(requestBody, createLinkSchema);
    const data = await paymentLinkService.create({ businessId, ...validateRequestData });

    return res.status(201).json({
      status: true,
      message: "Payment link created successfully.",
      data
    });
  } catch (error) {
    logger.error("Error occurred while creating payment link:", error);
    next(error);
  }
};

export const getTransactionLinkHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { reference, link, businessName, expiresInSeconds } = await paymentLinkService.get(getReference(req));

    return res.status(200).json({
      status: true,
      data: { reference, item: link.item, total_price: link.total_price, businessName, expiresInSeconds },
    });
  } catch (error) {
    logger.error("Error occurred while fetching payment link:", error);
    next(error);
  }
};

export const payTransactionLinkHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestBody = req.body;
    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    const validateRequestData = validate(requestBody, payLinkSchema);
    const result = await paymentLinkService.pay(getReference(req), validateRequestData);

    return res.status(200).json({
      status: true,
      message: "Payment initialized successfully.",
      data: result,
    });
  } catch (error) {
    logger.error("Error occurred while starting payment:", error);
    next(error);
  }
};


export const webhookHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestBody = req.body as IPaymentWebhookPayload;
    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    if (!requestBody.data?.reference || !requestBody.event) throw new Error("Invalid webhook payload");
    await transactionService.processWebhook(requestBody);

    return res.json({
      status: true,
      message: "Webhook processed successfully",
      correlationId: req.correlationId,
    });
  } catch (error) {
    logger.error("Error occurred while processing webhook:", error);
    next(error);
  }
};


export const verifyPaymentHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const reference = req.query.reference;
    if (typeof reference !== "string" || !reference.trim()) throw new Error("Reference not found");
    const data = await paymentService.verify(reference);

    return res.status(200).json({
      status: true,
      message: "Payment verified successfully",
    });
  } catch (error) {
    logger.error("Error occurred while verifying payment:", error);
    next(error);
  }
};
