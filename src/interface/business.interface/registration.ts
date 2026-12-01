import { Types } from "mongoose";

export interface IBusinessRegistrationInterface {
  _id?: Types.ObjectId | string;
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

export interface IVerifyOtpInterface {
  email: string;
  otp: string;
}

export interface IResendOtpInterface {
  email: string;
}

export interface IForgetPasswordInterface {
  email: string;
}

export interface IResetPasswordInterface {
  email: string;
  password: string;
}

export interface ILoginInterface {
  email: string;
  password: string;
}
