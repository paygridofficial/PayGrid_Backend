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
    return walletModel.findByIdAndUpdate(id, { $set: data }, { new: true });
  }

  async creditPending(businessId: string, amountKobo: number, session?: ClientSession) {
    return walletModel
      .findOneAndUpdate(
        { businessId },
        { $inc: { pendingBalance: amountKobo } },
        { new: true, upsert: true, session }
      )
      .exec();
  }
}

export const walletRepository = new WalletRepository();