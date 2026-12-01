"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loginHandler = exports.resetPasswordHandler = exports.forgetPasswordHandler = exports.verifyHandler = exports.registerHandler = void 0;
const registration_1 = require("../../schema/business.schema/registration");
const logger_1 = __importDefault(require("../../utils/logger"));
const validation_1 = require("../../middlewares/validation");
const registration_2 = require("../../services/business.service/registration");
const registerHandler = async (req, res, next) => {
    try {
        const requestBody = req.body;
        if (!requestBody || Object.keys(requestBody).length === 0)
            throw new Error("Request body is empty");
        const validateRequestData = (0, validation_1.validate)(requestBody, registration_1.registerSchema);
        await (0, registration_2.registerBusiness)(validateRequestData);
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
        const validateRequestData = (0, validation_1.validate)(requestBody, registration_1.verifyOtpSchema);
        await (0, registration_2.verifyEmail)(validateRequestData);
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
        const validateRequestData = (0, validation_1.validate)(requestBody, registration_1.forgetPasswordSchema);
        await (0, registration_2.forgetPassword)(validateRequestData);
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
const resetPasswordHandler = async (req, res, next) => {
    try {
        const requestBody = req.body;
        if (!requestBody || Object.keys(requestBody).length === 0)
            throw new Error("Request body is empty");
        const validateRequestData = (0, validation_1.validate)(requestBody, registration_1.resetPasswordSchema);
        await (0, registration_2.resetPassword)(validateRequestData);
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
        const validateRequestData = (0, validation_1.validate)(requestBody, registration_1.loginSchema);
        const data = await (0, registration_2.login)(validateRequestData);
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
