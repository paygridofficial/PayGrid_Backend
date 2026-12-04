import { Types } from "mongoose";

export type WalletStatus = "active" | "frozen" | "closed";

export interface IWalletInterface {
  _id?: Types.ObjectId | string;
  businessId: Types.ObjectId | string;
  balance: number;
  kycStatus: boolean;
  pendingBalance: number;
  currency: "NGN";
  walletStatus: WalletStatus;
  createdAt?: Date;
  updatedAt?: Date;
}
