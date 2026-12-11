import appSettings from "../../config/environment";
import { generateOtp } from "../../helper/generators";
import { IAdminRegistrationInterface, IBusinessRegistrationInterface, IForgetPasswordInterface, IGetAccountInterface, ILoginInterface, IResetPasswordInterface, IUpdatePasswordInterface, IUpdateProfilePictureInterface, IVerifyOtpInterface } from "../../interface/auth.interface/auth";
import { deleteCachedData, getCachedData, setCachedData } from "../../config/redis";
import { brevoEmailService } from "../../utils/brevo";
import { comparePassword, hashPassword } from "../../helper/password";
import logger from "../../utils/logger";
import { email } from "zod";
import { generateAccessToken, generateRefreshToken } from "../../utils/token";
import { TokenPayload } from "../../interface/token.interface/token";
import { businessRepository } from "../../repositories/auth.repo/auth";
import { createWallet } from "../business.sevice/wallet";
import { walletRepository } from "../../repositories/business.repo/wallet";
import { deleteImageFromCloudinary } from "../../utils/cloudinary";
import { formatPhone } from "../../helper/titleCase";


export const registerBusiness = async (request: IBusinessRegistrationInterface) => {
  const normalizedEmail = request.email.trim().toLowerCase();
  const normalizedPhone = formatPhone(request.phone_number);

  const existingBusiness = await businessRepository.findEmailOrPhone(
    normalizedEmail,
    normalizedPhone,
  );

  if (existingBusiness?.isVerified) {
    const field = existingBusiness.email === normalizedEmail ? "email" : "phone number";
    const error = new Error(`A business with this ${field} already exists.`) as Error & {
      statusCode: number;
    };
    error.statusCode = 409;
    throw error;
  }

  const payload = {
    name: request.name,
    email: normalizedEmail,
    phone_number: normalizedPhone,
    password: await hashPassword(request.password),
    address: request.address,
  };

  const business = existingBusiness
    ? await businessRepository.update(existingBusiness._id!, payload)
    : await businessRepository.create(payload);

  if (!business) throw new Error("Account does not exist.");

  const existingWallet = await walletRepository.findByBusinessId(business._id!.toString());
  if (!existingWallet) await createWallet(business._id);
  const cacheKey = `${appSettings.cashedKey}${normalizedEmail}`;
  const otp = await generateOtp();
  await setCachedData(cacheKey, otp, 600);
  await brevoEmailService.sendOtpEmail(normalizedEmail, otp, request.name);
  logger.info(`OTP email sent successfully to ${normalizedEmail}`);
};


export const registerAdmin = async (request: IAdminRegistrationInterface) => {
  const normalizedEmail = request.email.trim().toLowerCase();
  const existingBusiness = await businessRepository.adminFindEmail(normalizedEmail);

  if (existingBusiness?.isVerified) {
    const error = new Error(`An admin with this ${existingBusiness.email} already exists.`) as Error & {
      statusCode: number;
    };
    error.statusCode = 409;
    throw error;
  }

  const payload = {
    name: request.name,
    email: normalizedEmail,
    password: await hashPassword(request.password),
  };

  await businessRepository.createAdmin(payload);
  logger.info('Admin created successfully');
};


export const verifyEmail = async (request: IVerifyOtpInterface) => {
  const normalizedEmail = request.email.trim().toLowerCase();
  const otp = request.otp;
  const business = await businessRepository.findEmail(normalizedEmail);
  if (!business) throw new Error("Account does not exist.");
  const cacheKey = `${appSettings.cashedKey}${normalizedEmail}`;
  const cachedOtp = await getCachedData(cacheKey);
  if (otp !== cachedOtp) throw new Error("Otp expired or invalid.");
  await businessRepository.update(business._id!, { isVerified: true })
  await deleteCachedData(cacheKey);
  await brevoEmailService.sendWelcomeEmail(normalizedEmail, business.name);
  logger.info(`Email verified successfully`);
};


export const forgetPassword = async (request: IForgetPasswordInterface) => {
  const normalizedEmail = request.email.trim().toLowerCase();
  const business = await businessRepository.findEmail(normalizedEmail);
  if (!business) throw new Error("Account does not exist.");
  const cacheKey = `${appSettings.cashedKey}${normalizedEmail}`;
  const otp = await generateOtp();
  await setCachedData(cacheKey, otp, 600);
  await brevoEmailService.sendPasswordResetEmail(normalizedEmail, otp, business.name);
  logger.info(`Reset password requested`);
};


export const updatePassword = async (request: IUpdatePasswordInterface) => {
  const business = await businessRepository.findById(request.id);
  if (!business) throw new Error("Account does not exist.");
  const compare = await comparePassword(request.currentPassword, business.password);
  if (!compare) throw new Error("Enter your correct password.");
  const password = await hashPassword(request.newPassword)
  await businessRepository.update(request.id, { password });
  logger.info('Password updated successfully');
  return 'Password updated successfully';
};


export const updateProfilePicture = async (request: IUpdateProfilePictureInterface) => {
  const business = await businessRepository.findById(request.id);

  if (!business) {
    await deleteImageFromCloudinary(request.image.public_id);
    throw new Error("Account does not exist.");
  }

  const oldPublicId = business.image?.public_id;

  try {
    await businessRepository.update(request.id, { image: request.image });
  } catch (error) {
    await deleteImageFromCloudinary(request.image.public_id);
    throw error;
  }

  if (oldPublicId && oldPublicId !== request.image.public_id) {
    try {
      await deleteImageFromCloudinary(oldPublicId);
    } catch (error) {
      logger.error("Failed to delete old profile picture:", error);
    }
  }

  logger.info("Profile picture updated successfully");
  return "Profile picture updated successfully";
};


export const resendOtp = async (request: IForgetPasswordInterface) => {
  const normalizedEmail = request.email.trim().toLowerCase();
  const business = await businessRepository.findEmail(normalizedEmail);
  if (!business) throw new Error("Account does not exist.");
  const cacheKey = `${appSettings.cashedKey}${normalizedEmail}`;
  const otp = await generateOtp();
  await setCachedData(cacheKey, otp, 600);
  await brevoEmailService.sendOtpEmail(normalizedEmail, otp, business.name);
  logger.info(`Reset password requested`);
};


export const resetPassword = async (request: IResetPasswordInterface) => {
  const normalizedEmail = request.email.trim().toLowerCase();
  const business = await businessRepository.findEmail(normalizedEmail);
  if (!business) throw new Error("Account does not exist.");
  await businessRepository.update(business._id!, { password: await hashPassword(request.password) })
  logger.info(`Reset password successful`);
};


export const login = async (request: ILoginInterface) => {
  const normalizedEmail = request.email.trim().toLowerCase();

  const [business, admin] = await Promise.all([
    businessRepository.findEmail(normalizedEmail),
    businessRepository.adminFindEmail(normalizedEmail)
  ]);

  const user = business || admin;
  if (!user || !user._id) throw new Error("Invalid credentials.");
  const confirmPassword = await comparePassword(request.password, user.password);
  if (!confirmPassword) throw new Error("Invalid credentials.");
  if (!user.isVerified) throw new Error("Email not verified. Please verify your email to continue.");
  const wallet = await walletRepository.findByBusinessId(user._id.toString());
  const payload: TokenPayload = { id: String(user._id) };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);
  logger.info(`Login successful for ${normalizedEmail}`);

  return {
    accessToken,
    refreshToken,
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone_number: user.role === 'business' ? user.phone_number : null,
      address: user.role === 'business' ? user.address : null,
      isVerified: user.isVerified,
      role: user.role,
    },
    wallet
  };
};


export const getOne = async (request: IGetAccountInterface) => {
  const business = await businessRepository.findById(request.id);
  if (!business) throw new Error("Account not found.");
  logger.info('Business account fetched successfully');
  return business;
};


export const getAll = async () => {
  const businesses = await businessRepository.find();
  if (!Array.isArray(businesses)) throw new Error("Invalid data");
  logger.info('Businesses account fetched successfully');
  return businesses;
};
