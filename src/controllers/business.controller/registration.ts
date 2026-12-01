import { type Request, type Response, type NextFunction } from "express";
import { IBusinessRegistrationInterface, IForgetPasswordInterface, ILoginInterface, IResetPasswordInterface, IVerifyOtpInterface } from "../../interface/business.interface/registration";
import { forgetPasswordSchema, loginSchema, registerSchema, resetPasswordSchema, verifyOtpSchema } from "../../schema/business.schema/registration";
import logger from "../../utils/logger";
import { validate } from "../../middlewares/validation";
import { registerBusiness, forgetPassword, verifyEmail, resetPassword, login } from "../../services/business.service/registration";


export const registerHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestBody = req.body;
    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    const validateRequestData = validate(requestBody, registerSchema);
    await registerBusiness(validateRequestData as IBusinessRegistrationInterface);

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


export const verifyHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestBody = req.body;
    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    const validateRequestData = validate(requestBody, verifyOtpSchema);
    await verifyEmail(validateRequestData as IVerifyOtpInterface);

    return res.status(200).json({
      status: true,
      message: "Email verified successfully."
    });
  } catch (error) {
    console.log("error:", error);
    logger.error('Error occurred while verifying email:', error);
    next(error);
  }
};


export const forgetPasswordHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestBody = req.body;
    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    const validateRequestData = validate(requestBody, forgetPasswordSchema);
    await forgetPassword(validateRequestData as IForgetPasswordInterface);

    return res.status(200).json({
      status: true,
      message: "Reset password requested. Otp has been sent to email.",
    });
  } catch (error) {
    console.log("error:", error);
    logger.error('Error occurred while requesting reset password:', error);
    next(error);
  }
};


export const resetPasswordHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestBody = req.body;
    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    const validateRequestData = validate(requestBody, resetPasswordSchema);
    await resetPassword(validateRequestData as IResetPasswordInterface);

    return res.status(200).json({
      status: true,
      message: "Password has been reset.",
    });
  } catch (error) {
    console.log("error:", error);
    logger.error('Error occurred while resetting password:', error);
    next(error);
  }
};


export const loginHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestBody = req.body;
    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    const validateRequestData = validate(requestBody, loginSchema);
    const data = await login(validateRequestData as ILoginInterface);

    return res.status(200).json({
      status: true,
      message: "Login successful.",
      data
    });
  } catch (error) {
    console.log("error:", error);
    logger.error('Error occurred while logging in:', error);
    next(error);
  }
};
