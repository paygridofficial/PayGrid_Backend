import { type Request, type Response, type NextFunction } from "express";
import { IBusinessRegistrationInterface } from "../../interface/business.interface/registration";
import { registerSchema } from "../../schema/business.schema/registration";
import logger from "../../utils/logger";
import { validate } from "../../middlewares/validation";


export const registerHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestBody = req.body;

    if (!requestBody || Object.keys(requestBody).length === 0) {
      throw new Error("Request body is empty");
    };

    const validateRequestData = validate(requestBody, registerSchema);

    const registeredBusiness = await studentControllers.registerStudent(validateRequestData as IBusinessRegistrationInterface);

    return res.status(201).json({
      status: true,
      message: "Business registered successfully. Proceed to verify email.",
    });
  } catch (error) {
    console.log("error:", error);
    logger.error('Error occurred while registering business:', error);
    next(error);
  }
};