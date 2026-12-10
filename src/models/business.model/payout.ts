import { Schema, model } from "mongoose";
import { IPayoutInterface, PAYOUT_STATUSES } from "../../interface/business.interface/payout";

const payoutSchema = new Schema<IPayoutInterface>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: "businesses", required: true, index: true },
    reference: { type: String, required: true, unique: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    fee: { type: Number, required: true, min: 0, default: 0 },
    netAmount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: "NGN", enum: ["NGN"] },
    status: { type: String, required: true, enum: PAYOUT_STATUSES, default: "pending", index: true },
    gatewayStatus: { type: String, trim: true },
    failureReason: { type: String, trim: true },
    narration: { type: String, trim: true },
    bank: {
      bank_name: { type: String, required: true, trim: true },
      bank_code: { type: String, required: true, trim: true },
      account_name: { type: String, required: true, trim: true },
      account_number: { type: String, required: true, trim: true },
    },
    paidAt: { type: Date },
  },
  { timestamps: true, versionKey: false }
);

payoutSchema.index({ businessId: 1, status: 1, createdAt: -1 });

const payoutModel = model<IPayoutInterface>("payouts", payoutSchema);

export default payoutModel;
