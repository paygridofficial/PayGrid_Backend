import { type Request, type Response, type NextFunction } from "express";


// export const createTransactionLinkHandler = async (req: Request, res: Response, next: NextFunction) => {
//   try {
//     const requestBody = req.body;
//     if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
//     const validateRequestData = validate(requestBody, registerSchema);
//     await registerBusiness(validateRequestData as IBusinessRegistrationInterface);

import { IPaymentWebhookPayload } from "../../interface/business.interface/transaction";
import logger from "../../utils/logger";

//     return res.status(201).json({
//       status: true,
//       message: "Business registered successfully. Proceed to verify email.",
//     });
//   } catch (error) {
//     console.log("error:", error);
//     logger.error('Error occurred while registering business:', error);
//     next(error);
//   }
// };


export const webhookHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestBody = req.body as IPaymentWebhookPayload;

    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    if (!requestBody.data?.reference || !requestBody.event) throw new Error("Invalid webhook payload");


    // await paymentService.processWebhook(requestBody);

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