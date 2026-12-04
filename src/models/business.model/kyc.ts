import { Schema, model } from "mongoose";
import { IIdentityInterface } from "../../interface/business.interface/kyc";

const kycSchema = new Schema<IIdentityInterface>(
  {
    businessId: {
      type: Schema.Types.ObjectId,
      ref: "businesses",
      required: true,
      unique: true,
      index: true,
    },
    firstname: { type: String, required: true, trim: true },
    lastname: { type: String, required: true, trim: true },
    kyc: {
      verification_consent: { type: Boolean, required: true },
      id: { type: String, required: true, trim: true, select: false },
      type: { type: String, required: true, enum: ["NIN", "BVN"], uppercase: true },
    },
    bank: {
      bank_name: { type: String, required: true, trim: true },
      bank_code: { type: String, required: true, trim: true },
      account_name: { type: String, required: true, trim: true },
      account_number: { type: String, required: true, trim: true, match: /^\d{10}$/ },
    },
  },
  { timestamps: true, versionKey: false }
);

kycSchema.index({
  createdAt: 1,
});

kycSchema.pre("validate", function () {
  if (!this.kyc?.verification_consent) {
    this.invalidate("kyc.verification_consent", "Verification consent is required.");
  }
});

const kycModel = model<IIdentityInterface>("kycs", kycSchema);
export default kycModel;
