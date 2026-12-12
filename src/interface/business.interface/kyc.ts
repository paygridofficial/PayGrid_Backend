import { Types } from "mongoose";

export interface IIdentityPayload {
  firstname?: string;
  lastname?: string;
  bank: {
    bank_name: string;
    bank_code: string;
    account_name?: string;
    account_number: string;
  };
}

export interface IIdentityInterface extends IIdentityPayload {
  _id?: Types.ObjectId | string;
  businessId: Types.ObjectId | string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IKycInitializeRequest {
  id: string;
  verification_consent: boolean;
  type: "NIN" | "BVN";
}

export interface IBankResolveRequest {
  bank_code: string;
  account_number: string;
}

export interface IKycInitializeResponse {
  status: boolean;
  message: string;
  data: {
    first_name: string;
    last_name: string;
  };
}

export interface IBankResolveResponse {
  status: boolean;
  message: string;
  data: {
    bank_name: string;
    bank_code: string;
    account_number: string;
    account_name: string;
  }
}
