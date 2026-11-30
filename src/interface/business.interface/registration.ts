import { Types } from "mongoose";

export interface IBusinessRegistrationInterface {
  name: string;
  email: string;
  phone_number: string;
  address: string;
  role?: string;
  password: string;
  isVerified?: boolean;
  isActivated?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
