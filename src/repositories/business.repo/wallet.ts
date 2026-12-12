import { ClientSession, Types } from "mongoose";
import walletModel from "../../models/business.model/wallet";
import { IWalletInterface } from "../../interface/business.interface/wallet";

class WalletRepository {
  async findById(id: string): Promise<IWalletInterface | null> {
    const wallet = await walletModel.findById(id).exec();
    return wallet ?? null;
  }

  async findByBusinessId(businessId: string): Promise<IWalletInterface | null> {
    const wallet = await walletModel.findOne({ businessId }).exec();
    return wallet ?? null;
  }

  async create(payload: Pick<IWalletInterface, "businessId">) {
    const data = await walletModel.create(payload);
    return data;
  }

  async update(id: Types.ObjectId | string, data: Partial<IWalletInterface>) {
    return walletModel.findByIdAndUpdate(id, { $set: data }, { returnDocument: "after" });
  }

  async updateByBusinessId(businessId: Types.ObjectId | string, data: Partial<IWalletInterface>) {
    return walletModel.findOneAndUpdate({ businessId }, { $set: data }, { returnDocument: "after" });
  }

  async creditPending(businessId: string, amount: number, session?: ClientSession) {
    return walletModel
      .findOneAndUpdate(
        { businessId },
        { $inc: { pendingBalance: amount } },
        { new: true, upsert: true, session }
      )
      .exec();
  }

  async debitBalance(businessId: string, amount: number, session?: ClientSession) {
    return walletModel
      .findOneAndUpdate(
        { businessId, kycStatus: true, walletStatus: "active", balance: { $gte: amount } },
        { $inc: { balance: -amount } },
        { new: true, session }
      )
      .exec();
  }

  async creditBalance(businessId: string, amount: number, session?: ClientSession) {
    return walletModel
      .findOneAndUpdate(
        { businessId },
        { $inc: { balance: amount } },
        { new: true, session }
      )
      .exec();
  }

  async settleEscrow(businessId: string, escrowAmount: number, vendorShare: number, session?: ClientSession) {
    return walletModel
      .findOneAndUpdate(
        { businessId, pendingBalance: { $gte: escrowAmount } },
        { $inc: { pendingBalance: -escrowAmount, balance: vendorShare } },
        { new: true, session }
      )
      .exec();
  }
}

export const walletRepository = new WalletRepository();
