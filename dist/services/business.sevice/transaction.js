"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentService = exports.PaymentService = void 0;
const mongoose_1 = require("mongoose");
const environment_1 = __importDefault(require("../../config/environment"));
const transaction_1 = require("../../repositories/business.repo/transaction");
const brevo_1 = require("../../utils/brevo");
const logger_1 = __importDefault(require("../../utils/logger"));
const generators_1 = require("../../helper/generators");
const payment_1 = require("../../helper/payment");
const normalizePaymentStatus = (status) => {
    switch (status?.trim().toLowerCase()) {
        case "success":
        case "successful":
        case "paid":
        case "charge.success":
            return "successful";
        case "failed":
        case "failure":
        case "declined":
        case "charge.failed":
        case "error":
            return "failed";
        default:
            return "pending";
    }
};
const resolveGatewayFailureReason = (payload) => {
    return payload.message?.trim() || payload.narration?.trim() || payload.status?.trim() || "Payment failed";
};
const toTitleCase = (name) => name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
class PaymentService {
    buildPaymentUrls() {
        const baseApiUrl = environment_1.default.api.baseUrl.replace(/\/+$/, "");
        const redirectUrl = environment_1.default.api.redirectUrl.replace(/\/+$/, "");
        return {
            redirectUrl: `${redirectUrl}/verifypayment`,
            notificationUrl: `${baseApiUrl}/api/v1/payments/webhook`,
        };
    }
    buildVerificationResponse(record) {
        return {
            reference: record.reference,
            paymentStatus: record.status,
            amount: record.amount,
            currency: record.currency,
            ...(record.paidAt ? { paidAt: record.paidAt } : {}),
            ...(record.failureReason ? { failureReason: record.failureReason } : {}),
        };
    }
    async sendOutNotification(reference) {
        const current = await transaction_1.paymentRepository.findReference(reference);
        if (!current || current.status === "pending")
            return;
        const status = current.status;
        const record = await transaction_1.paymentRepository.claimNotification(reference, status);
        if (!record) {
            return;
        }
        try {
            if (status === "successful") {
                await brevo_1.brevoEmailService.sendPaymentSuccessEmail({
                    email: record.client_email,
                    name: record.client_name,
                    amount: record.amount,
                    currency: record.currency,
                    reference: record.reference,
                });
            }
            else {
                await brevo_1.brevoEmailService.sendPaymentFailureEmail({
                    email: record.client_email,
                    name: record.client_name,
                    amount: record.amount,
                    currency: record.currency,
                    reference: record.reference,
                    failureReason: record.failureReason,
                });
            }
            await transaction_1.paymentRepository.markNotificationSent(reference);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            await transaction_1.paymentRepository.markNotificationFailed(reference, message);
            logger_1.default.error("Failed to send payment outcome email.", { reference, paymentStatus: status, error: message });
        }
    }
    async initializePayment(request) {
        const amount = Number(request.amount);
        if (!Number.isFinite(amount) || amount <= 0)
            throw new Error("Amount must be greater than zero.");
        if (!mongoose_1.Types.ObjectId.isValid(request.businessId))
            throw new Error("Invalid business.");
        const email = request.client_email.trim().toLowerCase();
        const name = toTitleCase(request.client_name);
        const reference = await (0, generators_1.generateReference)();
        const urls = this.buildPaymentUrls();
        const payload = {
            amount,
            currency: request.currency,
            reference,
            customer: { name, email },
            redirect_url: urls.redirectUrl,
            notification_url: urls.notificationUrl,
        };
        const result = await (0, payment_1.handlePayment)(payload);
        const checkoutUrl = result?.data?.checkout_url;
        if (!checkoutUrl)
            throw new Error("Payment gateway did not return a checkout URL.");
        await transaction_1.paymentRepository.create({
            businessId: new mongoose_1.Types.ObjectId(request.businessId),
            client_name: name,
            client_email: email,
            amount,
            currency: request.currency,
            reference,
            status: "pending",
            gatewayStatus: "pending",
        });
        logger_1.default.info("Payment initialized successfully.", { reference, businessId: request.businessId });
        return { reference, checkout_url: checkoutUrl, paymentStatus: "pending" };
    }
    async confirmPayment(reference, source) {
        const existing = await transaction_1.paymentRepository.findReference(reference);
        if (!existing)
            throw new Error("Payment record not found.");
        if (existing.status !== "successful") {
            const result = await (0, payment_1.verifyPayment)(reference);
            const gatewayStatus = String(result?.data?.status ?? "pending");
            const incoming = normalizePaymentStatus(gatewayStatus);
            const allowedCurrent = incoming === "pending" ? ["pending"] : ["pending", "failed"];
            const update = {
                $set: {
                    status: incoming,
                    gatewayStatus,
                    ...(incoming === "successful" ? { paidAt: new Date() } : {}),
                    ...(incoming === "failed"
                        ? {
                            failureReason: resolveGatewayFailureReason({
                                status: gatewayStatus,
                                message: typeof result?.message === "string" ? result.message : undefined,
                                narration: typeof result?.data?.narration === "string" ? result.data.narration : undefined,
                            }),
                        }
                        : {}),
                },
                ...(incoming !== "failed" ? { $unset: { failureReason: "" } } : {}),
            };
            await transaction_1.paymentRepository.updateStatusByReference(reference, allowedCurrent, update);
        }
        await this.sendOutNotification(reference);
        const refreshed = await transaction_1.paymentRepository.findReference(reference);
        if (!refreshed)
            throw new Error("Payment record not found.");
        logger_1.default.info("Payment confirmation completed.", { reference, source, paymentStatus: refreshed.status });
        return this.buildVerificationResponse(refreshed);
    }
    async processWebhook(payload) {
        return this.confirmPayment(payload.data.reference, "webhook");
    }
}
exports.PaymentService = PaymentService;
exports.paymentService = new PaymentService();
