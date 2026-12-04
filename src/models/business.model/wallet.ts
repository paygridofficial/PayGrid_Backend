import { Schema, model } from "mongoose";
import { IWalletInterface } from "../../interface/business.interface/wallet";

const walletSchema = new Schema<IWalletInterface>(
  {
    businessId: {
      type: Schema.Types.ObjectId,
      ref: "businesses",
      required: true,
      unique: true,
    },
    balance: { type: Number, required: true, default: 0, min: 0 },
    pendingBalance: { type: Number, required: true, default: 0, min: 0 },
    kycStatus: { type: Boolean, required: true, default: false },
    currency: { type: String, required: true, default: "NGN", enum: ["NGN"], immutable: true },
    walletStatus: {
      type: String,
      required: true,
      default: "active",
      enum: ["active", "frozen", "closed"],
      index: true,
    },
  },
  { timestamps: true, versionKey: false }
);

const walletModel = model<IWalletInterface>("wallets", walletSchema);

export default walletModel;
