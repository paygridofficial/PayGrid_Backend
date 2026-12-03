"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.profilePictureSchema = exports.changePasswordSchema = exports.loginSchema = exports.resendOtpSchema = exports.updatePasswordSchema = exports.forgetPasswordSchema = exports.verifyOtpSchema = exports.resetPasswordSchema = exports.registerSchema = void 0;
const zod_1 = __importDefault(require("zod"));
exports.registerSchema = zod_1.default.object({
    name: zod_1.default.string().min(3, "First name must be at least 3 characters"),
    email: zod_1.default.string().email("Enter a valid email"),
    address: zod_1.default.string().min(10, "Address must be at least 10 characters"),
    phone_number: zod_1.default.string().regex(/^0[789][01]\d{8}$/, "Enter a valid phone-number"),
    password: zod_1.default.string()
        .min(8, "New password must be at least 8 characters")
        .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[A-Za-z\d]{8,}$/, "Password must contain at least one uppercase letter, one lowercase letter, and one number")
});
exports.resetPasswordSchema = zod_1.default.object({
    email: zod_1.default.string().email("Enter a valid email"),
    password: zod_1.default.string()
        .min(8, "New password must be at least 8 characters")
        .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[A-Za-z\d]{8,}$/, "Password must contain at least one uppercase letter, one lowercase letter, and one number")
});
exports.verifyOtpSchema = zod_1.default.object({
    email: zod_1.default.string().email("Enter a valid email"),
    otp: zod_1.default.string().length(6, "OTP must be 6 characters long")
});
exports.forgetPasswordSchema = zod_1.default.object({
    email: zod_1.default.string().email("Enter a valid email"),
});
exports.updatePasswordSchema = zod_1.default.object({
    currentPassword: zod_1.default.string()
        .min(8, "New password must be at least 8 characters")
        .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[A-Za-z\d]{8,}$/, "Password must contain at least one uppercase letter, one lowercase letter, and one number"),
    newPassword: zod_1.default.string()
        .min(8, "New password must be at least 8 characters")
        .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[A-Za-z\d]{8,}$/, "Password must contain at least one uppercase letter, one lowercase letter, and one number")
});
exports.resendOtpSchema = zod_1.default.object({
    email: zod_1.default.string().email("Enter a valid email"),
});
exports.loginSchema = zod_1.default.object({
    email: zod_1.default.string().email("Enter a valid email"),
    password: zod_1.default.string().min(1, "Password is required"),
});
exports.changePasswordSchema = zod_1.default.object({
    studentId: zod_1.default.string().min(1, "Student ID is required"),
    email: zod_1.default.string().email("Enter a valid email"),
    oldPassword: zod_1.default.string().min(1, "Current password is required"),
    newPassword: zod_1.default.string()
        .min(8, "New password must be at least 8 characters")
        .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[A-Za-z\d]{8,}$/, "New password must contain at least one uppercase letter, one lowercase letter, and one number")
});
exports.profilePictureSchema = zod_1.default.object({
    url: zod_1.default.string().trim().min(1, "Photo URL is required"),
    public_id: zod_1.default.string().trim().min(1, "Photo public ID is required"),
});
