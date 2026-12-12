import { Types } from "mongoose";
import { IIdentityInterface } from "../../interface/business.interface/kyc";
import kycModel from "../../models/business.model/kyc";

class KycRepository {
  async findById(id: string): Promise<IIdentityInterface | null> {
    const kyc = await kycModel.findById(id).exec();
    return kyc ?? null;
  }

  async findByBusinessId(businessId: string): Promise<IIdentityInterface | null> {
    const kyc = await kycModel.findOne({ businessId }).exec();
    return kyc ?? null;
  }

  async find(): Promise<IIdentityInterface[]> {
    return kycModel.find().lean().exec();
  }

  async create(payload: IIdentityInterface) {
    const data = await kycModel.create(payload);
    return data;
  }

  async update(businessId: Types.ObjectId | string, data: Partial<IIdentityInterface>) {
    return kycModel.findByIdAndUpdate(businessId, { $set: data }, { returnDocument: "after" });
  }

    async updateByBusinessId(businessId: Types.ObjectId | string, data: Partial<IIdentityInterface>) {
    return kycModel.findOneAndUpdate({ businessId }, { $set: data }, { returnDocument: "after" });
  }
}

export const kycRepository = new KycRepository();
