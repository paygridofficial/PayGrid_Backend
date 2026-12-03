"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const transaction_1 = require("../../interface/business.interface/transaction");
const paymentSchema = new mongoose_1.Schema({
    businessId: { type: mongoose_1.Schema.Types.ObjectId, required: true, index: true },
    client_name: { type: String, required: true, trim: true },
    client_email: { type: String, required: true, trim: true, lowercase: true, index: true },
    amount: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true, trim: true },
    reference: { type: String, required: true, unique: true, trim: true },
    status: { type: String, required: true, enum: transaction_1.PAYMENT_STATUSES, default: "pending" },
    gatewayStatus: { type: String, trim: true },
    failureReason: { type: String, trim: true },
    paidAt: { type: Date },
    emailNotificationStatus: { type: String, required: true, enum: transaction_1.PAYMENT_NOTIFICATION_STATUSES, default: "pending" },
    lastNotifiedPaymentStatus: { type: String, enum: ["successful", "failed"] },
    notificationSentAt: { type: Date },
    emailNotificationError: { type: String, trim: true }
}, {
    timestamps: true,
    versionKey: false
});
paymentSchema.index({ businessId: 1, status: 1, createdAt: -1 });
const paymentModel = (0, mongoose_1.model)("payments", paymentSchema);
exports.default = paymentModel;
