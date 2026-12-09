import { Types } from "mongoose";

export interface IPaymentLinkPicture {
  url: string;
  public_id: string;
}

export interface IPaymentLink {
  businessId: Types.ObjectId | string;
  item: {
    name: string;
    description: string;
    quantity: number;
    unit_price: number;
    pictures: IPaymentLinkPicture[];
  };
  total_price: number;
  duration: number;
}

export type ICreatePaymentLink = Omit<IPaymentLink, "total_price"> & { total_price?: number };