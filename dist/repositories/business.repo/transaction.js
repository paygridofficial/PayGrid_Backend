"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentRepository = void 0;
const payment_1 = __importDefault(require("../../models/business.model/payment"));
class PaymentRepository {
    async findById(id) {
        const payment = await payment_1.default.findById(id).exec();
        return payment ?? null;
    }
    async findEmail(email) {
        const payment = await payment_1.default.findOne({ client_email: email.toLowerCase() }).exec();
        return payment ?? null;
    }
    async findReference(reference) {
        const payment = await payment_1.default.findOne({ reference }).exec();
        return payment ?? null;
    }
    async findTrackingId(trackingId) {
        const payment = await payment_1.default.findOne({ trackingId }).exec();
        return payment ?? null;
    }
    async findDeliveryCode(configured) {
        const payment = await payment_1.default.findOne({ configured }).exec();
        return payment ?? null;
    }
    async create(payload) {
        const data = await payment_1.default.create(payload);
        return data;
    }
    async updateStatusByReference(reference, allowedCurrent, update) {
        const payment = await payment_1.default
            .findOneAndUpdate({ reference, status: { $in: allowedCurrent } }, update, { new: true })
            .exec();
        return payment ?? null;
    }
    async claimNotification(reference, status) {
        const payment = await payment_1.default
            .findOneAndUpdate({ reference, status, lastNotifiedPaymentStatus: { $ne: status } }, { $set: { lastNotifiedPaymentStatus: status, emailNotificationStatus: "pending" } }, { new: true })
            .exec();
        return payment ?? null;
    }
    async markNotificationSent(reference) {
        await payment_1.default
            .updateOne({ reference }, {
            $set: { emailNotificationStatus: "sent", notificationSentAt: new Date() },
            $unset: { emailNotificationError: "" },
        })
            .exec();
    }
    async markNotificationFailed(reference, error) {
        await payment_1.default
            .updateOne({ reference }, {
            $set: { emailNotificationStatus: "failed", emailNotificationError: error },
            $unset: { lastNotifiedPaymentStatus: "" },
        })
            .exec();
    }
}
exports.paymentRepository = new PaymentRepository();
