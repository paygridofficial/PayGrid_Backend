"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAll = exports.getOne = exports.login = exports.resetPassword = exports.resendOtp = exports.updateProfilePicture = exports.updatePassword = exports.forgetPassword = exports.verifyEmail = exports.registerBusiness = void 0;
const environment_1 = __importDefault(require("../../config/environment"));
const generators_1 = require("../../helper/generators");
const redis_1 = require("../../config/redis");
const brevo_1 = require("../../utils/brevo");
const password_1 = require("../../helper/password");
const logger_1 = __importDefault(require("../../utils/logger"));
const token_1 = require("../../utils/token");
const auth_1 = require("../../repositories/auth.repo/auth");
const registerBusiness = async (request) => {
    const normalizedEmail = request.email.trim().toLowerCase();
    const normalizedPhone = request.phone_number.startsWith("0")
        ? `+234${request.phone_number.slice(1)}`
        : request.phone_number;
    const existingBusiness = await auth_1.businessRepository.findEmailOrPhone(normalizedEmail, normalizedPhone);
    if (existingBusiness?.isVerified) {
        const field = existingBusiness.email === normalizedEmail ? "email" : "phone number";
        const error = new Error(`A business with this ${field} already exists.`);
        error.statusCode = 409;
        throw error;
    }
    const payload = {
        name: request.name,
        email: normalizedEmail,
        phone_number: normalizedPhone,
        password: await (0, password_1.hashPassword)(request.password),
        address: request.address,
    };
    const business = existingBusiness
        ? await auth_1.businessRepository.update(existingBusiness._id, payload)
        : await auth_1.businessRepository.create(payload);
    if (!business)
        throw new Error("Account does not exist.");
    const cacheKey = `${environment_1.default.cashedKey}${normalizedEmail}`;
    const otp = await (0, generators_1.generateOtp)();
    await (0, redis_1.setCachedData)(cacheKey, otp, 600);
    await brevo_1.brevoEmailService.sendOtpEmail(normalizedEmail, otp, request.name);
    logger_1.default.info(`OTP email sent successfully to ${normalizedEmail}`);
};
exports.registerBusiness = registerBusiness;
const verifyEmail = async (request) => {
    const normalizedEmail = request.email.trim().toLowerCase();
    const otp = request.otp;
    const business = await auth_1.businessRepository.findEmail(normalizedEmail);
    if (!business)
        throw new Error("Account does not exist.");
    const cacheKey = `${environment_1.default.cashedKey}${normalizedEmail}`;
    const cachedOtp = await (0, redis_1.getCachedData)(cacheKey);
    if (otp !== cachedOtp)
        throw new Error("Otp expired or invalid.");
    await auth_1.businessRepository.update(business._id, { isVerified: true });
    await (0, redis_1.deleteCachedData)(cacheKey);
    await brevo_1.brevoEmailService.sendWelcomeEmail(normalizedEmail, business.name);
    logger_1.default.info(`Email verified successfully`);
};
exports.verifyEmail = verifyEmail;
const forgetPassword = async (request) => {
    const normalizedEmail = request.email.trim().toLowerCase();
    const business = await auth_1.businessRepository.findEmail(normalizedEmail);
    if (!business)
        throw new Error("Account does not exist.");
    const cacheKey = `${environment_1.default.cashedKey}${normalizedEmail}`;
    const otp = await (0, generators_1.generateOtp)();
    await (0, redis_1.setCachedData)(cacheKey, otp, 600);
    await brevo_1.brevoEmailService.sendPasswordResetEmail(normalizedEmail, otp, business.name);
    logger_1.default.info(`Reset password requested`);
};
exports.forgetPassword = forgetPassword;
const updatePassword = async (request) => {
    const business = await auth_1.businessRepository.findById(request.id);
    if (!business)
        throw new Error("Account does not exist.");
    const compare = await (0, password_1.comparePassword)(request.currentPassword, business.password);
    if (!compare)
        throw new Error("Enter your correct password.");
    const password = await (0, password_1.hashPassword)(request.newPassword);
    await auth_1.businessRepository.update(request.id, { password });
    logger_1.default.info('Password updated successfully');
    return 'Password updated successfully';
};
exports.updatePassword = updatePassword;
const updateProfilePicture = async (request) => {
    const business = await auth_1.businessRepository.findById(request.id);
    if (!business)
        throw new Error("Account does not exist.");
    await auth_1.businessRepository.update(request.id, { image: request.image });
    logger_1.default.info(`Profile picture updated successfully`);
    return 'Profile picture updated successfully';
};
exports.updateProfilePicture = updateProfilePicture;
const resendOtp = async (request) => {
    const normalizedEmail = request.email.trim().toLowerCase();
    const business = await auth_1.businessRepository.findEmail(normalizedEmail);
    if (!business)
        throw new Error("Account does not exist.");
    const cacheKey = `${environment_1.default.cashedKey}${normalizedEmail}`;
    const otp = await (0, generators_1.generateOtp)();
    await (0, redis_1.setCachedData)(cacheKey, otp, 600);
    await brevo_1.brevoEmailService.sendOtpEmail(normalizedEmail, otp, business.name);
    logger_1.default.info(`Reset password requested`);
};
exports.resendOtp = resendOtp;
const resetPassword = async (request) => {
    const normalizedEmail = request.email.trim().toLowerCase();
    const business = await auth_1.businessRepository.findEmail(normalizedEmail);
    if (!business)
        throw new Error("Account does not exist.");
    await auth_1.businessRepository.update(business._id, { password: await (0, password_1.hashPassword)(request.password) });
    logger_1.default.info(`Reset password successful`);
};
exports.resetPassword = resetPassword;
const login = async (request) => {
    const normalizedEmail = request.email.trim().toLowerCase();
    const business = await auth_1.businessRepository.findEmail(normalizedEmail);
    if (!business || !business._id)
        throw new Error("Invalid credentials.");
    const confirmPassword = await (0, password_1.comparePassword)(request.password, business.password);
    if (!confirmPassword)
        throw new Error("Invalid credentials.");
    if (!business.isVerified)
        throw new Error("Email not verified. Please verify your email to continue.");
    const payload = { id: String(business._id) };
    const token = (0, token_1.generateToken)(payload);
    logger_1.default.info(`Login successful for ${normalizedEmail}`);
    return {
        token,
        business: {
            id: business._id,
            name: business.name,
            email: business.email,
            phone_number: business.phone_number,
            address: business.address,
            isVerified: business.isVerified,
            isActivated: business.isActivated,
            role: business.role,
        },
    };
};
exports.login = login;
const getOne = async (request) => {
    const business = await auth_1.businessRepository.findById(request.id);
    if (!business)
        throw new Error("Account not found.");
    logger_1.default.info('Business account fetched successfully');
    return business;
};
exports.getOne = getOne;
const getAll = async () => {
    const businesses = await auth_1.businessRepository.find();
    if (!Array.isArray(businesses))
        throw new Error("Invalid data");
    logger_1.default.info('Businesses account fetched successfully');
    return businesses;
};
exports.getAll = getAll;
