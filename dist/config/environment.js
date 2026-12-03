"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
const projectRoot = path_1.default.resolve(__dirname, "../../../");
dotenv_1.default.config({ path: path_1.default.join(projectRoot, ".env") });
const parseNumber = (value, fallback) => {
    if (!value) {
        return fallback;
    }
    const parsedValue = Number(value);
    return Number.isNaN(parsedValue) ? fallback : parsedValue;
};
const normalizeEnvValue = (value) => {
    return value?.trim() ?? "";
};
const appSettings = {
    auth: {
        bcryptSaltRounds: process.env.BCRYPT_SALT,
        jwtKey: process.env.JWT_KEY
    },
    app: {
        port: parseNumber(process.env.PORT, 2020),
        nodeEnv: process.env.NODE_ENV ?? "development",
        baseUrl: process.env.APP_BASE_URL ?? "http://localhost:5173",
    },
    api: {
        baseUrl: normalizeEnvValue(process.env.API_BASE_URL)
            || normalizeEnvValue(process.env.APP_BASE_URL)
            || "http://localhost:5000",
        redirectUrl: normalizeEnvValue(process.env.REDIRECT_BASE_URL)
            || normalizeEnvValue(process.env.REDIRECT_BASE_URL)
            || "http://localhost:5173"
    },
    redis: {
        redisHost: process.env.REDIS_URL ?? '',
        redisPort: parseNumber(process.env.REDIS_PORT, 6379),
        redisPassword: process.env.REDIS_PASSWORD ?? ''
    },
    cashedKey: {
        otp: process.env.BUSINESS_CACHED_OTP,
        id: process.env.BUSINESS_CACHED_ID,
        otpTTL: process.env.OTP_TTL
    },
    database: {
        databaseUrl: normalizeEnvValue(process.env.DB_URL)
    },
    brevo: {
        name: normalizeEnvValue(process.env.BREVO_SENDER_NAME) || "Skill Scale Up",
        email: normalizeEnvValue(process.env.BREVO_SENDER_EMAIL),
        apiKey: normalizeEnvValue(process.env.BREVO_API_KEY)
    },
    kora: {
        secretKey: normalizeEnvValue(process.env.KORA_SECRET_KEY),
        checkoutUrl: normalizeEnvValue(process.env.KORA_CHECKOUT_URL),
        verifyUrl: normalizeEnvValue(process.env.KORA_VERIFY_URL),
        payoutUrl: normalizeEnvValue(process.env.KORA_PAYOUT_URL),
        refundUrl: normalizeEnvValue(process.env.KORA_REFUND_URL),
    },
    cloudinary: {
        cloudName: normalizeEnvValue(process.env.CLOUDINARY_CLOUD_NAME),
        apiKey: normalizeEnvValue(process.env.CLOUDINARY_API_KEY),
        apiSecret: normalizeEnvValue(process.env.CLOUDINARY_API_SECRET),
        profileFolder: normalizeEnvValue(process.env.CLOUDINARY_PROFILE_FOLDER) || "lms/profiles",
    },
};
exports.default = appSettings;
