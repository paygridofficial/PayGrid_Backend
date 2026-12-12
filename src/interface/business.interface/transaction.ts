import { Types } from "mongoose";
import { IPaymentLink } from "./paymentLink";

export const PAYMENT_STATUSES = ["pending", "successful", "failed"] as const;
export const TRANSACTION_STATUSES = ["awaiting_payment", "paid", "shipped", "delivered", "released", "disputed", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];
export const PAYMENT_NOTIFICATION_STATUSES = ["pending", "sent", "failed"] as const;
export type PaymentNotificationStatus = (typeof PAYMENT_NOTIFICATION_STATUSES)[number];
export type PaymentSource = "verify" | "webhook";

export interface ITransactionInitializationRequest {
  businessId: string;
  amount: number;
  duration: number;
  courrier_name?: string;
  courrier_phone: string;
  currency: string;
  client_name: string;
  client_email: string;
  client_phone: string;
  reference?: string;
  item: IPaymentLink["item"];
}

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
  trackingId: string;
  paymentStatus: PaymentStatus;
  amount: number;
  currency: string;
  paidAt?: Date;
  failureReason?: string;
}

export interface ITransactionInterface {
  businessId: Types.ObjectId | string;
  amount: number;
  duration: number;
  currency: string;
  courrier_name?: string;
  courrier_phone?: string;
  delivery_code?: string | null;
  return_code?: string | null;
  client_name: string;
  client_email: string;
  client_phone: string;
  reference: string;
  trackingId?: string | null;
  item?: IPaymentLink["item"];
  checkoutUrl?: string;
  status: PaymentStatus;
  transactionStatus: TransactionStatus;
  gatewayStatus?: string;
  failureReason?: string;
  refundedAmount?: number;
  paidAt?: Date;
  emailNotificationStatus: PaymentNotificationStatus;
  lastNotifiedPaymentStatus?: Extract<PaymentStatus, "successful" | "failed">;
  notificationSentAt?: Date;
  emailNotificationError?: string;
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

export interface ITrackingId {
  trackingId: string;
}

export interface IVerifyTracking {
  email: string;
  otp: string;
}

export interface IShippedInterface {
  courrier_name: string;
  courrier_phone: string;
}