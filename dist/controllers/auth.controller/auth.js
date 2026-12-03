"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateProfilePictureHandler = exports.updatePasswordHandler = exports.getAllHandler = exports.getOneHandler = exports.loginHandler = exports.resetPasswordHandler = exports.resendOtpHandler = exports.forgetPasswordHandler = exports.verifyHandler = exports.registerHandler = void 0;
const auth_1 = require("../../schema/auth.schema/auth");
const logger_1 = __importDefault(require("../../utils/logger"));
const validation_1 = require("../../middlewares/validation");
const auth_2 = require("../../services/auth.service/auth");
const params_1 = require("../../helper/params");
const registerHandler = async (req, res, next) => {
    try {
        const requestBody = req.body;
        if (!requestBody || Object.keys(requestBody).length === 0)
            throw new Error("Request body is empty");
        const validateRequestData = (0, validation_1.validate)(requestBody, auth_1.registerSchema);
        await (0, auth_2.registerBusiness)(validateRequestData);
        return res.status(201).json({
            status: true,
            message: "Business registered successfully. Proceed to verify email.",
        });
    }
    catch (error) {
        console.log("error:", error);
        logger_1.default.error('Error occurred while registering business:', error);
        next(error);
    }
};
exports.registerHandler = registerHandler;
const verifyHandler = async (req, res, next) => {
    try {
        const requestBody = req.body;
        if (!requestBody || Object.keys(requestBody).length === 0)
            throw new Error("Request body is empty");
        const validateRequestData = (0, validation_1.validate)(requestBody, auth_1.verifyOtpSchema);
        await (0, auth_2.verifyEmail)(validateRequestData);
        return res.status(200).json({
            status: true,
            message: "Email verified successfully."
        });
    }
    catch (error) {
        console.log("error:", error);
        logger_1.default.error('Error occurred while verifying email:', error);
        next(error);
    }
};
exports.verifyHandler = verifyHandler;
const forgetPasswordHandler = async (req, res, next) => {
    try {
        const requestBody = req.body;
        if (!requestBody || Object.keys(requestBody).length === 0)
            throw new Error("Request body is empty");
        const validateRequestData = (0, validation_1.validate)(requestBody, auth_1.forgetPasswordSchema);
        await (0, auth_2.forgetPassword)(validateRequestData);
        return res.status(200).json({
            status: true,
            message: "Reset password requested. Otp has been sent to email.",
        });
    }
    catch (error) {
        console.log("error:", error);
        logger_1.default.error('Error occurred while requesting reset password:', error);
        next(error);
    }
};
exports.forgetPasswordHandler = forgetPasswordHandler;
const resendOtpHandler = async (req, res, next) => {
    try {
        const requestBody = req.body;
        if (!requestBody || Object.keys(requestBody).length === 0)
            throw new Error("Request body is empty");
        const validateRequestData = (0, validation_1.validate)(requestBody, auth_1.forgetPasswordSchema);
        await (0, auth_2.forgetPassword)(validateRequestData);
        return res.status(200).json({
            status: true,
            message: "Otp has been sent to email.",
        });
    }
    catch (error) {
        console.log("error:", error);
        logger_1.default.error('Error occurred while resending otp:', error);
        next(error);
    }
};
exports.resendOtpHandler = resendOtpHandler;
const resetPasswordHandler = async (req, res, next) => {
    try {
        const requestBody = req.body;
        if (!requestBody || Object.keys(requestBody).length === 0)
            throw new Error("Request body is empty");
        const validateRequestData = (0, validation_1.validate)(requestBody, auth_1.resetPasswordSchema);
        await (0, auth_2.resetPassword)(validateRequestData);
        return res.status(200).json({
            status: true,
            message: "Password has been reset.",
        });
    }
    catch (error) {
        console.log("error:", error);
        logger_1.default.error('Error occurred while resetting password:', error);
        next(error);
    }
};
exports.resetPasswordHandler = resetPasswordHandler;
const loginHandler = async (req, res, next) => {
    try {
        const requestBody = req.body;
        if (!requestBody || Object.keys(requestBody).length === 0)
            throw new Error("Request body is empty");
        const validateRequestData = (0, validation_1.validate)(requestBody, auth_1.loginSchema);
        const data = await (0, auth_2.login)(validateRequestData);
        return res.status(200).json({
            status: true,
            message: "Login successful.",
            data
        });
    }
    catch (error) {
        console.log("error:", error);
        logger_1.default.error('Error occurred while logging in:', error);
        next(error);
    }
};
exports.loginHandler = loginHandler;
const getOneHandler = async (req, res, next) => {
    try {
        const id = (0, params_1.getParamString)(req.params.id, "id");
        const business = await (0, auth_2.getOne)({ id });
        return res.status(200).json({
            status: true,
            data: business
        });
    }
    catch (error) {
        console.log("error:", error);
        logger_1.default.error('Error occurred while fetching business account:', error);
        next(error);
    }
};
exports.getOneHandler = getOneHandler;
const getAllHandler = async (req, res, next) => {
    try {
        const businesses = await (0, auth_2.getAll)();
        return res.status(200).json({
            status: true,
            data: businesses
        });
    }
    catch (error) {
        console.log("error:", error);
        logger_1.default.error('Error occurred while fetching business account:', error);
        next(error);
    }
};
exports.getAllHandler = getAllHandler;
const updatePasswordHandler = async (req, res, next) => {
    try {
        const id = (0, params_1.getParamString)(req.user?.id, "id");
        const requestBody = req.body;
        if (!requestBody || Object.keys(requestBody).length === 0)
            throw new Error("Request body is empty");
        const validateRequestData = (0, validation_1.validate)(requestBody, auth_1.updatePasswordSchema);
        const result = await (0, auth_2.updatePassword)(Object.assign(validateRequestData, { id }));
        return res.status(200).json({
            status: true,
            data: result
        });
    }
    catch (error) {
        console.log("error:", error);
        logger_1.default.error('Error occurred while fetching business account:', error);
        next(error);
    }
};
exports.updatePasswordHandler = updatePasswordHandler;
const updateProfilePictureHandler = async (req, res, next) => {
    try {
        const id = (0, params_1.getParamString)(req.user?.id, "id");
        const requestBody = req.body;
        if (!requestBody || Object.keys(requestBody).length === 0)
            throw new Error("Request body is empty");
        const validateRequestData = (0, validation_1.validate)(requestBody, auth_1.profilePictureSchema);
        const { url, public_id } = validateRequestData;
        const result = await (0, auth_2.updateProfilePicture)({ id, image: { url, public_id } });
        return res.status(200).json({
            status: true,
            data: result
        });
    }
    catch (error) {
        console.log("error:", error);
        logger_1.default.error('Error occurred while fetching business account:', error);
        next(error);
    }
};
exports.updateProfilePictureHandler = updateProfilePictureHandler;
