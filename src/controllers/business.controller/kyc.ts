import { type Request, type Response, type NextFunction } from "express";
import { getParamString } from "../../helper/params";
import { validate } from "../../middlewares/validation";
import logger from "../../utils/logger";
import { uploadKyc } from "../../services/business.sevice/kyc";
import { kycSchema } from "../../schema/business.schema/kyc";

export const kycHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const businessId = getParamString(req.user?.id, "id");
    const requestBody = req.body;
    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    const validateRequestData = validate(requestBody, kycSchema);

    if (validateRequestData.kyc.id) {
      validateRequestData.kyc.type === 'NIN' ?
        Object.assign(validateRequestData.kyc, { id: '55555555555' }) :
        Object.assign(validateRequestData.kyc, { id: '22222222222' })
    };

    const result = await uploadKyc({ businessId, ...validateRequestData });

    return res.status(200).json({
      status: true,
      message: result.message,
      data: { first_name: result.first_name, last_name: result.last_name },
    });
  } catch (error) {
    console.log("error:", error);
    logger.error('Error occurred while uploading kyc:', error);
    next(error);
  }
};