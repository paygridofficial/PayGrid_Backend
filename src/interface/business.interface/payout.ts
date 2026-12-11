import { Types } from "mongoose";

export const PAYOUT_STATUSES = ["pending", "failed", "successful"] as const;
export type PayoutStatus = (typeof PAYOUT_STATUSES)[number];

export interface IRefundInitializeResponse {
    status: boolean;
    message: string;
    data: {
        refund_reference: string,
        refund_date: string,
        status: string,
        payment_reference: string,
        reason: string,
        amount_returned: number,
    };
}

export interface IRefundPayload {
    amount: number;
    payment_reference: string;
    reference: string;
    reason: string;
    webhook_url?: string;
}

export interface IPayoutInitializeResponse {
    status: boolean;
    message: string;
    data: {
        amount: string,
        fee: string,
        currency: string,
        status: string,
        reference: string,
        narration: string,
        customer: {
            name: string,
            email: string,
        }
    };
}

export interface IPayoutPayload {
    reference: string;
    notification_url?: string;
    destination: {
        type: "bank_account";
        amount: number;
        currency: "NGN";
        narration?: string;
        customer: {
            name: string;
            email: string;
        };
        bank_account: {
            bank: string;
            account: string
        }
    }
}

export interface IPayoutInitializeRequest {
    businessId: string;
    amount: number;
}

export interface IPayoutInterface {
    _id?: Types.ObjectId | string;
    businessId: Types.ObjectId | string;
    reference: string;
    amount: number;
    fee: number;
    netAmount: number;
    currency: "NGN";
    status: PayoutStatus;
    gatewayStatus?: string;
    failureReason?: string;
    narration?: string;
    bank: {
        bank_name: string;
        bank_code: string;
        account_name: string;
        account_number: string;
    };
    paidAt?: Date;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface IPayoutWebhookPayload {
    event: "transfer.success" | "transfer.failed";
    data: {
        reference: string;
        status: string;
        amount: number;
        fee?: number;
        currency: string;
        message?: string;
    };
}

export interface IPayoutVerifyResponse {
    status: boolean;
    message: string;
    data?: {
        reference: string;
        status: string;
        amount?: number | string;
        fee?: number | string;
        currency?: string;
        narration?: string;
        message?: string;
    };
}