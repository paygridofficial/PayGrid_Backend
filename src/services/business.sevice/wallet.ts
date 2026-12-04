import { Types } from "mongoose";
import { walletRepository } from "../../repositories/business.repo/wallet";

export const createWallet = async (businessId: string | Types.ObjectId) => {
  const id = businessId.toString();
  const existing = await walletRepository.findByBusinessId(id);
  if (existing) return existing;

  try {
    const wallet = await walletRepository.create({ businessId: id });
    return wallet;
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      const created = await walletRepository.findByBusinessId(id);
      if (created) return created;
    }
    throw error;
  }
};
