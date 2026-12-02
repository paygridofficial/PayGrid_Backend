import { Types } from "mongoose";
import businessModel from "../../models/business.model/registration";
import { IBusinessRegistrationInterface } from "../../interface/business.interface/registration";

class BusinessRepository {
  async findById(id: string): Promise<IBusinessRegistrationInterface | null> {
    const business = await businessModel.findById(id).exec();
    return business ?? null;
  }

  async findEmail(email: string): Promise<IBusinessRegistrationInterface | null> {
    const business = await businessModel.findOne({ email: email.toLowerCase() }).exec();
    return business ?? null;
  }

  async findEmailOrPhone(email: string, phone: string): Promise<IBusinessRegistrationInterface | null> {
    const [Email, Phone] = await Promise.all([
      await businessModel.findOne({ email: email.toLowerCase() }).exec(),
      await businessModel.findOne({ phone_number: phone }).exec(),
    ]);

    const business = Email || Phone;
    return business ?? null;
  }

  async create(payload: IBusinessRegistrationInterface) {
    const data = await businessModel.create(payload);
    return data;
  }

  async update(id: Types.ObjectId | string, data: Partial<IBusinessRegistrationInterface>) {
    return businessModel.findByIdAndUpdate(id, { $set: data }, { new: true });
  }
}

export const businessRepository = new BusinessRepository();