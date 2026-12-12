import { type Request, type Response, type NextFunction } from "express";
import { deleteImageFromCloudinary, uploadImagesToCloudinary, type UploadedImage } from "../../utils/cloudinary";
import logger from "../../utils/logger";
import { getParamString } from "../../helper/params";
import validate from "../../middlewares/validation";
import { paymentLinkService } from "../../services/business.sevice/paymentLink";
import { createLinkSchema, payLinkSchema, shippedSchema, trackingSchema, verifyTransactionOtpSchema } from "../../schema/business.schema/transaction";
import { IPaymentWebhookPayload, IShippedInterface, ITrackingId, IVerifyTracking } from "../../interface/business.interface/transaction";
import { IPayoutWebhookPayload } from "../../interface/business.interface/payout";
import { isValidKoraSignature } from "../../helper/kora";
import { transactionService } from "../../services/business.sevice/transaction";
import { payoutService } from "../../services/business.sevice/payout";
import { buildPagination } from "../../helper/pagination";

const PRODUCT_FOLDER = "paygrid/products";

const getReference = (req: Request): string => {
  const ref = req.query.ref;
  if (typeof ref !== "string" || ref.trim().length === 0) throw new Error("Payment reference is required.");
  return ref;
};

export const createTransactionLinkHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const businessId = getParamString(req.user?.id, "id");
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    const fields = validate(req.body, createLinkSchema);
    let pictures: UploadedImage[] = [];

    try {
      pictures = await uploadImagesToCloudinary(files, PRODUCT_FOLDER);

      const data = await paymentLinkService.create({
        businessId,
        item: {
          name: fields.name,
          description: fields.description,
          quantity: fields.quantity,
          unit_price: fields.unit_price,
          pictures,
        },
        duration: Number(fields.duration)
      });

      return res.status(201).json({
        status: true,
        message: "Payment link created successfully.",
        data
      });
    } catch (error) {
      await Promise.allSettled(pictures.map((picture) => deleteImageFromCloudinary(picture.public_id)));
      throw error;
    }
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

export const verifyPaymentHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const reference = req.query.reference;
    if (typeof reference !== "string" || reference.trim().length === 0) {
      throw new Error("Payment reference is required.");
    }

    const result = await transactionService.confirmPayment(reference.trim(), "verify");

    return res.status(200).json({
      status: true,
      message: "Payment verification completed.",
      data: result,
    });
  } catch (error) {
    logger.error("Error occurred while verifying payment:", error);
    next(error);
  }
};

export const getAllHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const offset = (page - 1) * limit;

    const { items, total } = await transactionService.getAll(req.user!._id.toString(), {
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
    logger.error("Error occurred while fetching transactions:", error);
    next(error);
  }
};

export const getOneHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = getParamString(req.params.id, "id");
    const transaction = await transactionService.getOne(id, req.user!._id.toString());

    return res.status(200).json({ status: true, data: transaction });
  } catch (error) {
    logger.error("Error occurred while fetching transaction:", error);
    next(error);
  }
};

const PAYMENT_EVENTS = new Set(["charge.success", "charge.failed"]);
const PAYOUT_EVENTS = new Set(["transfer.success", "transfer.failed"]);

const NON_RETRYABLE_MESSAGES = new Set([
  "Transaction record not found.",
  "Payment amount does not match the transaction.",
  "Payout record not found.",
]);


export const webhookHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestBody = req.body as IPaymentWebhookPayload;

    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    if (!requestBody.data?.reference || !requestBody.event) throw new Error("Invalid webhook payload");

    if (!isValidKoraSignature(requestBody.data, req.header("x-korapay-signature"))) {
      logger.warn("Webhook rejected: invalid signature.", { correlationId: req.correlationId });
      return res.status(401).json({ status: false, message: "Invalid signature" });
    }

    const isPayoutEvent = PAYOUT_EVENTS.has(requestBody.event);

    if (!isPayoutEvent && !PAYMENT_EVENTS.has(requestBody.event)) {
      return res.status(200).json({ status: true, message: "Event ignored", correlationId: req.correlationId });
    }

    try {
      if (isPayoutEvent) {
        await payoutService.processWebhook(requestBody as unknown as IPayoutWebhookPayload);
      } else {
        await transactionService.processWebhook(requestBody);
      }
    } catch (error) {
      if (error instanceof Error && NON_RETRYABLE_MESSAGES.has(error.message)) {
        logger.warn("Webhook acknowledged without processing.", {
          reference: requestBody.data.reference,
          reason: error.message,
        });
        return res.status(200).json({ status: true, message: "Webhook acknowledged" });
      }
      throw error;
    }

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


export const trackingHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestBody = req.body;
    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    const validateRequestData = validate(requestBody, trackingSchema);
    const transaction = await transactionService.getOneByTrackingId((validateRequestData as ITrackingId));

    return res.status(200).json({ status: true, data: transaction });
  } catch (error) {
    logger.error("Error occurred while tracking transaction:", error);
    next(error);
  }
};


export const verifyTrackingHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestBody = req.body;
    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    const validateRequestData = validate(requestBody, verifyTransactionOtpSchema);
    const data = await transactionService.verifyTracking(validateRequestData as IVerifyTracking);

    return res.status(200).json({
      status: true,
      data
    });
  } catch (error) {
    console.log("error:", error);
    logger.error('Error occurred while verifying email:', error);
    next(error);
  }
};


export const shipOrderHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const transactionId = getParamString(req.params.transactionId, "transactionId");
    const requestBody = req.body;
    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    const validateRequestData = validate(requestBody, shippedSchema);
    await transactionService.shipOrder(validateRequestData as IShippedInterface, transactionId, req.user!._id.toString());

    return res.status(200).json({ status: true, message: "Order has been shipped" });
  } catch (error) {
    logger.error("Error occurred while shipping order:", error);
    next(error);
  }
};