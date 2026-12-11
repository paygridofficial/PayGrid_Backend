import { Types } from "mongoose";
import businessModel from "../../models/auth.model/auth";
import { IAdminRegistrationInterface, IBusinessRegistrationInterface } from "../../interface/auth.interface/auth";
import adminModel from "../../models/auth.model/admin";

class BusinessRepository {
  async findById(id: string): Promise<IBusinessRegistrationInterface | null> {
    const business = await businessModel.findById(id).exec();
    return business ?? null;
  }

  async find(): Promise<IBusinessRegistrationInterface[]> {
    return businessModel.find().lean().exec();
  }

  async findEmail(email: string): Promise<IBusinessRegistrationInterface | null> {
    const business = await businessModel.findOne({ email: email.toLowerCase() }).exec();
    return business ?? null;
  }

  async adminFindEmail(email: string): Promise<IAdminRegistrationInterface | null> {
    const admin = await adminModel.findOne({ email: email.toLowerCase() }).exec();
    return admin ?? null;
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

  async createAdmin(payload: IAdminRegistrationInterface) {
    const data = await adminModel.create(payload);
    return data;
  }
  
  async update(id: Types.ObjectId | string, data: Partial<IBusinessRegistrationInterface>) {
    const result = await businessModel.findByIdAndUpdate(id, { $set: data }, { new: true });
    console.log("result:", result)
    return result;
  }
}

export const businessRepository = new BusinessRepository();
