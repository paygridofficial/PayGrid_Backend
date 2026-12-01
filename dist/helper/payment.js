"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyPayment = exports.handlePayment = void 0;
const axios_1 = __importDefault(require("axios"));
const environment_1 = __importDefault(require("../config/environment"));
const logger_1 = __importDefault(require("../utils/logger"));
const processPaymentHeaders = () => ({
    Authorization: `Bearer ${environment_1.default.kora.secretKey}`,
    "Content-Type": "application/json",
    Accept: "application/json",
});
const verifyPaymentHeaders = () => ({
    Authorization: `Bearer ${environment_1.default.kora.secretKey}`,
});
const getErrorMessage = (error) => {
    if (axios_1.default.isAxiosError(error)) {
        return String(error.response?.data?.message ?? error.message);
    }
    return error instanceof Error ? error.message : "Unknown payment gateway error";
};
const handlePayment = async (payload) => {
    if (!environment_1.default.kora.checkoutUrl || !environment_1.default.kora.secretKey) {
        logger_1.default.error("Payment gateway is not configured correctly.", {
            provider: "kora",
            hasCheckoutUrl: Boolean(environment_1.default.kora.checkoutUrl),
            hasSecretKey: Boolean(environment_1.default.kora.secretKey),
        });
        throw new Error("Payment gateway is not configured correctly.");
    }
    try {
        const { data } = await axios_1.default.post(environment_1.default.kora.checkoutUrl, payload, {
            headers: processPaymentHeaders(),
            timeout: 15000,
        });
        return data;
    }
    catch (error) {
        logger_1.default.error("Error handling payment.", {
            provider: "kora",
            reference: payload.reference,
            error: getErrorMessage(error),
        });
        throw new Error("Unable to initialize payment at the moment.", { cause: getErrorMessage(error) });
    }
};
exports.handlePayment = handlePayment;
const verifyPayment = async (reference) => {
    if (!environment_1.default.kora.verifyUrl || !environment_1.default.kora.secretKey) {
        logger_1.default.error("Payment gateway verification is not configured correctly.", {
            provider: "kora",
            hasVerifyUrl: Boolean(environment_1.default.kora.verifyUrl),
            hasSecretKey: Boolean(environment_1.default.kora.secretKey),
        });
        throw new Error("Payment gateway verification is not configured correctly.");
    }
    try {
        const { data } = await axios_1.default.get(`${environment_1.default.kora.verifyUrl}/${reference}`, {
            headers: verifyPaymentHeaders(),
            timeout: 15000,
        });
        return data;
    }
    catch (error) {
        logger_1.default.error("Error verifying payment.", {
            provider: "kora",
            reference,
            error: getErrorMessage(error),
        });
        throw new Error("Unable to verify payment at the moment.", { cause: getErrorMessage(error) });
    }
};
exports.verifyPayment = verifyPayment;
