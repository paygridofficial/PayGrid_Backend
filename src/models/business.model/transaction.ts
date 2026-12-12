import { Schema, model } from "mongoose";
import { ITransactionInterface, PAYMENT_NOTIFICATION_STATUSES, PAYMENT_STATUSES, TRANSACTION_STATUSES } from "../../interface/business.interface/transaction";

const transactionSchema = new Schema<ITransactionInterface>({
  businessId: { type: Schema.Types.ObjectId, ref: "businesses", required: true, index: true },
  client_name: { type: String, required: true, trim: true },
  client_email: { type: String, required: true, trim: true, lowercase: true, index: true },
  client_phone: { type: String, required: true, trim: true, lowercase: true, index: true },
  amount: { type: Number, required: true, min: 1 },
  duration: { type: Number, required: true, min: 1, max: 14 },
  courrier_name: { type: String, index: true, default: '' },
  courrier_phone: { type: String, trim: true, index: true, default: '' },
  currency: { type: String, required: true, trim: true },
  reference: { type: String, required: true, unique: true, trim: true },
  delivery_code: { type: String, trim: true, uppercase: true },
  return_code: { type: String, trim: true, uppercase: true },
  trackingId: { type: String, trim: true, uppercase: true },
  item: {
    name: { type: String, trim: true },
    description: { type: String, trim: true, required: true },
    quantity: { type: Number },
    unit_price: { type: Number },
    pictures: [{ _id: false, url: { type: String, trim: true, required: true }, public_id: { type: String, trim: true, required: true } }],
  },
  checkoutUrl: { type: String, trim: true },
  status: { type: String, required: true, enum: PAYMENT_STATUSES, default: "pending" },
  transactionStatus: { type: String, required: true, enum: TRANSACTION_STATUSES, default: "awaiting_payment" },
  gatewayStatus: { type: String, trim: true },
  failureReason: { type: String, trim: true },
  refundedAmount: { type: Number },
  paidAt: { type: Date },
  emailNotificationStatus: { type: String, required: true, enum: PAYMENT_NOTIFICATION_STATUSES, default: "pending" },
  lastNotifiedPaymentStatus: { type: String, enum: ["successful", "failed"] },
  notificationSentAt: { type: Date },
  emailNotificationError: { type: String, trim: true }
}, {
  timestamps: true,
  versionKey: false
});

transactionSchema.index({ businessId: 1, status: 1, createdAt: -1 });

transactionSchema.index(
  { trackingId: 1 },
  { unique: true, partialFilterExpression: { trackingId: { $type: "string" } } }
);

const transactionModel = model<ITransactionInterface>("transactions", transactionSchema);

export default transactionModel;