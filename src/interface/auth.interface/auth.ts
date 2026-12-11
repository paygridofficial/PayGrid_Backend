import { Types } from "mongoose";

export interface IAdminRegistrationInterface {
  _id?: Types.ObjectId | string;
  name: string;
  email: string;
  password: string;
  role?: string;
  phone_number?: string;
  address?: string;
  isVerified?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IBusinessRegistrationInterface {
  _id?: Types.ObjectId | string;
  name: string;
  email: string;
  phone_number: string;
  address: string;
  role?: string;
  image?: {
    url: string;
    public_id: string;
  };
  password: string;
  isVerified?: boolean;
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

export interface IUpdatePasswordInterface {
  id: string;
  currentPassword: string;
  newPassword: string;
}

export interface IUpdateProfilePictureInterface {
  id: string;
  image: {
    url: string;
    public_id: string;
  };
}

export interface IResetPasswordInterface {
  email: string;
  password: string;
}

export interface ILoginInterface {
  email: string;
  password: string;
}

export interface IGetAccountInterface {
  id: string;
}
