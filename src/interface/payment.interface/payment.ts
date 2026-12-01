import { Types } from "mongoose";

export const PAYMENT_STATUSES = ["pending", "successful", "failed"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export const PAYMENT_FULFILLMENT_STATUSES = ["pending", "completed", "failed"] as const;
export type PaymentFulfillmentStatus = (typeof PAYMENT_FULFILLMENT_STATUSES)[number];
export const PAYMENT_NOTIFICATION_STATUSES = ["pending", "sent", "failed"] as const;
export type PaymentNotificationStatus = (typeof PAYMENT_NOTIFICATION_STATUSES)[number];

export interface IPaymentRequest {
  email: string;
  program: string;
}

export interface IPaymentVerifyRequest {
  reference: string;
}

export interface GatewayPayload {
  currency: string;
  amount: number;
  reference: string;
  customer: { name: string; email: string };
  redirect_url: string;
  notification_url: string;
}

export interface PaymentInitializationResponse {
  reference: string;
  checkout_url: string;
  paymentStatus: PaymentStatus;
}

// export interface PaymentVerificationResponse {
//   reference: string;
//   paymentStatus: PaymentStatus;
//   fulfillmentStatus: PaymentFulfillmentStatus;
//   applicationStatus?: "accepted";
//   failureReason?: string;
//   studentRecord?: {
//     firstName: string;
//     lastName: string;
//     email: string;
//     phoneNumber?: string;
//     status: StudentStatus;
//     onboardingProgress: OnboardingProgress;
//   };
// }

export interface PaymentWebhookPayload {
  event: string;
  data: {
    reference: string;
    status?: string;
    narration?: string;
    message?: string;
  };
}

export interface IPaymentInterface {
  programId: Types.ObjectId;
  studentId: Types.ObjectId;
  slug: string;
  amount: number;
  currency: string;
  reference: string;
  status: PaymentStatus;
  checkoutUrl?: string;
  gatewayStatus?: string;
  failureReason?: string;
  paidAt?: Date;
  fulfillmentStatus: PaymentFulfillmentStatus;
  fulfillmentProcessedAt?: Date;
  applicationId?: Types.ObjectId;
  emailNotificationStatus: PaymentNotificationStatus;
  lastNotifiedPaymentStatus?: Extract<PaymentStatus, "successful" | "failed">;
  notificationSentAt?: Date;
  emailNotificationError?: string;
}
