import { IBusinessRegistrationInterface } from "../interface/business.interface/registration";
import businessModel from "../models/business.model/registration";

class BusinessRepository {
  async findById(id: string): Promise<IBusinessRegistrationInterface | null> {
    const businesss = await businessModel.findById(id).exec();
    return businesss ?? null;
  }

  async findEmailOrPhone(email: string, phone: string): Promise<IBusinessRegistrationInterface | null> {
    const [Email, Phone] = await Promise.all([
      await businessModel.findOne({ email: email.toLowerCase() }),
      await businessModel.findOne({ phone_number: phone }),
    ]);

    const businesss = Email || Phone;
    return businesss ?? null;
  }

  async create(payload: IBusinessRegistrationInterface) {
    const data = await businessModel.create(payload);
    return data;
  }
}

export const businessRepository = new BusinessRepository();