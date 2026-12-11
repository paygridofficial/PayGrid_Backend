import { type Request, type Response, type NextFunction } from "express";
import { IAdminRegistrationInterface, IBusinessRegistrationInterface, IForgetPasswordInterface, IGetAccountInterface, ILoginInterface, IResetPasswordInterface, IUpdatePasswordInterface, IUpdateProfilePictureInterface, IVerifyOtpInterface } from "../../interface/auth.interface/auth";
import { adminRegisterSchema, forgetPasswordSchema, loginSchema, profilePictureSchema, registerSchema, resetPasswordSchema, updatePasswordSchema, verifyOtpSchema } from "../../schema/auth.schema/auth";
import logger from "../../utils/logger";
import { validate } from "../../middlewares/validation";
import { registerBusiness, forgetPassword, verifyEmail, resetPassword, login, getOne, getAll, updatePassword, updateProfilePicture, resendOtp, registerAdmin } from "../../services/auth.service/auth";
import { getParamString } from "../../helper/params";
import { clearAuthCookies, setAuthCookies } from "../../utils/cookies";
import { generateAccessToken, verifyToken } from "../../utils/token";
import { uploadImageToCloudinary } from "../../utils/cloudinary";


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


export const adminRegisterHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestBody = req.body;
    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    const validateRequestData = validate(requestBody, adminRegisterSchema);
    await registerAdmin(validateRequestData as IAdminRegistrationInterface);

    return res.status(201).json({
      status: true,
      message: "Admin account registered successfully.",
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


export const resendOtpHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestBody = req.body;
    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    const validateRequestData = validate(requestBody, forgetPasswordSchema);
    await resendOtp(validateRequestData as IForgetPasswordInterface);

    return res.status(200).json({
      status: true,
      message: "Otp has been sent to email.",
    });
  } catch (error) {
    console.log("error:", error);
    logger.error('Error occurred while resending otp:', error);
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
    const { data, refreshToken, accessToken, wallet } = await login(validateRequestData as ILoginInterface);
    await setAuthCookies(res, refreshToken);

    return res.status(200).json({
      status: true,
      message: "Login successful.",
      accessToken,
      data,
      wallet
    });
  } catch (error) {
    console.log("error:", error);
    logger.error('Error occurred while logging in:', error);
    next(error);
  }
};


export const getOneHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = getParamString(req.params.id, "id");
    const business = await getOne({ id })
    return res.status(200).json({
      status: true,
      data: business
    });
  } catch (error) {
    console.log("error:", error);
    logger.error('Error occurred while fetching business account:', error);
    next(error);
  }
};


export const getAllHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const businesses = await getAll()
    return res.status(200).json({
      status: true,
      data: businesses
    });
  } catch (error) {
    console.log("error:", error);
    logger.error('Error occurred while fetching business account:', error);
    next(error);
  }
};


export const updatePasswordHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = getParamString(req.user?.id, "id");
    const requestBody = req.body;
    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    const validateRequestData = validate(requestBody, updatePasswordSchema);
    const result = await updatePassword(Object.assign(validateRequestData, { id }) as IUpdatePasswordInterface);
    return res.status(200).json({
      status: true,
      data: result
    });
  } catch (error) {
    console.log("error:", error);
    logger.error('Error occurred while fetching business account:', error);
    next(error);
  }
};


export const updateProfilePictureHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = getParamString(req.user?.id, "id");
    const file = req.file;
    if (!file) throw new Error("No image uploaded");
    const uploaded = await uploadImageToCloudinary(file.buffer, "profile-pictures");
    const { url, public_id } = validate(uploaded, profilePictureSchema);
    const result = await updateProfilePicture({ id, image: { url, public_id } });

    return res.status(200).json({
      status: true, data: result
    });
  } catch (error) {
    logger.error("Error occurred while updating profile picture:", error);
    next(error);
  }
};


export const refreshTokenHandler = async (req: Request, res: Response) => {
  try {
    const token = req.cookies?.refreshToken;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Refresh token not found",
      });
    };

    const decoded = await verifyToken(token)
    const accessToken = generateAccessToken({ id: decoded.id });

    return res.status(200).json({
      success: true,
      message: "Token refreshed successfully",
      accessToken
    });

  } catch (error) {
    clearAuthCookies(res);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired refresh token",
    });
  }
};
