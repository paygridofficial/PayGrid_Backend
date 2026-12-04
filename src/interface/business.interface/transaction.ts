import { Types } from "mongoose";

export const PAYMENT_STATUSES = ["pending", "successful", "failed"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export const PAYMENT_NOTIFICATION_STATUSES = ["pending", "sent", "failed"] as const;
export type PaymentNotificationStatus = (typeof PAYMENT_NOTIFICATION_STATUSES)[number];
export type PaymentSource = "verify" | "webhook";

export interface IGatewayPayload {
  currency: string;
  amount: number;
  reference: string;
  customer: { name: string; email: string };
  redirect_url: string;
  notification_url: string;
}

export interface IGatewayInitializeResponse {
  status: boolean;
  message: string;
  data: { reference: string; checkout_url: string };
}

export interface IGatewayVerifyResponse {
  status: boolean;
  message: string;
  data: {
    reference: string;
    status: string;
    amount?: number | string;
    currency?: string;
    narration?: string;
  };
}

export interface IPaymentInitializationResponse {
  reference: string;
  checkout_url: string;
  paymentStatus: PaymentStatus;
}

export interface IPaymentVerifyRequest {
  reference: string;
}

export interface IPaymentWebhookPayload {
  event: string;
  data: {
    reference: string;
    status?: string;
    narration?: string;
    message?: string;
  };
}

export interface IPaymentVerificationResponse {
  reference: string;
  paymentStatus: PaymentStatus;
  amount: number;
  currency: string;
  paidAt?: Date;
  failureReason?: string;
}

export interface IPaymentLinkPicture {
  url: string;
  public_id: string;
}


export interface ITransactionInterface {
  businessId: Types.ObjectId | string;
  amount: number;
  currency: string;
  delivery_code?: string | null;
  client_name: string;
  client_email: string;
  reference: string;
  trackingId?: string | null;
  checkoutUrl?: string;
  status: PaymentStatus;
  gatewayStatus?: string;
  failureReason?: string;
  paidAt?: Date;
  emailNotificationStatus: PaymentNotificationStatus;
  lastNotifiedPaymentStatus?: Extract<PaymentStatus, "successful" | "failed">;
  notificationSentAt?: Date;
  emailNotificationError?: string;
  item: {
    name: string;
    description: string;
    quantity: number;
    unit_price: number;
    pictures: IPaymentLinkPicture[];
  };
}

export interface IPaymentWebhookPayload {
  event: string;
  data: {
    reference: string;
    status?: string;
    narration?: string;
    message?: string;
  };
}

export interface IPaymentCheckout {
  reference: string;
  checkoutUrl: string;
}

export interface IPaymentVerification {
  reference: string;
  status: PaymentStatus;
  gatewayStatus: string;
  amount?: number;
  currency?: string;
  failureReason?: string;
}

export interface ITransactionInitializationRequest {
  businessId: string;
  amount: number;
  currency: string;
  client_name: string;
  client_email: string;
  reference?: string;
  item: {
    name: string;
    description: string;
    quantity: number;
    unit_price: number;
    pictures: IPaymentLinkPicture[];
  };
}
