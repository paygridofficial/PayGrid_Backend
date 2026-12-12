import { Types } from "mongoose";

export const DISPUTE_STATUSES = [
    "awaiting_vendor",
    "under_review",
    "resolved",
    "pending request",
    "return_requested",
    "return_in_transit",
    "return_received",
    "return_rejected",
    "return_not_received",
] as const;
export type DisputeStatus = (typeof DISPUTE_STATUSES)[number];
export const OPEN_DISPUTE_STATUSES = [
    "awaiting_vendor",
    "under_review",
    "return_requested",
    "return_in_transit",
    "return_received",
    "return_rejected",
    "return_not_received",
] as const;
export const DISPUTE_REASONS = ["not_received", "wrong_item", "damaged", "not_as_described"] as const;
export type DisputeReason = (typeof DISPUTE_REASONS)[number];
export const DISPUTE_OUTCOMES = ["release", "refund", "split"] as const;
export type DisputeOutcome = (typeof DISPUTE_OUTCOMES)[number];
export const DISPUTE_EVENT_TYPES = [
    "raised",
    "vendor_replied",
    "resolved",
    "return_requested",
    "return_shipped",
    "return_received",
    "return_rejected",
    "return_not_received",
] as const;
export type DisputeEventType = (typeof DISPUTE_EVENT_TYPES)[number];
export const DISPUTE_ACTORS = ["buyer", "vendor", "admin"] as const;
export type DisputeActor = (typeof DISPUTE_ACTORS)[number];
export const RETURN_STATUSES = ["requested", "in_transit", "received", "rejected", "not_received"] as const;
export type ReturnStatus = (typeof RETURN_STATUSES)[number];
export const RETURN_CONDITIONS = ["as_expected", "problem"] as const;
export type ReturnCondition = (typeof RETURN_CONDITIONS)[number];
export const MAX_RETURN_CODE_ATTEMPTS = 5;

export const DISPUTABLE_ORDER_STATUSES = ["paid", "shipped", "delivered"] as const;
export type DisputableOrderStatus = (typeof DISPUTABLE_ORDER_STATUSES)[number];

export const isDisputableOrderStatus = (status: string | undefined): status is DisputableOrderStatus =>
    status !== undefined && DISPUTABLE_ORDER_STATUSES.some((value) => value === status);

export interface IDisputeEvidence {
    url: string;
    public_id: string;
    resource_type?: "image" | "video";
}

export interface IDisputeEvent {
    type: DisputeEventType;
    at: Date;
    by: DisputeActor;
    actorId?: string;
}

export interface IDisputeVendorResponse {
    message: string;
    evidence: IDisputeEvidence[];
    respondedAt: Date;
}

export interface IDisputeResolution {
    outcome: DisputeOutcome;
    refundAmount: number;
    reason: string;
    resolvedAt: Date;
    moneyMovement: "simulated";
}

export interface IDisputeReturn {
    status: ReturnStatus;
    requestReason: string;
    requestedAt: Date;
    returnAddress: string;
    buyerDeadline: Date;
    vendorDeadline?: Date;
    courierName?: string;
    courierPhone?: string;
    waybill?: string;
    receiptPhoto?: IDisputeEvidence[];
    packingProof?: IDisputeEvidence[];
    codeAttempts?: number;
    shippedAt?: Date;
    receivedAt?: Date;
    vendorCondition?: ReturnCondition | "not_received";
    vendorMessage?: string;
    vendorEvidence?: IDisputeEvidence[];
    vendorReportedAt?: Date;
}

export interface IDisputeInterface {
    businessId: Types.ObjectId | string;
    transactionId: Types.ObjectId | string;
    reference: string;
    phone: string;
    reason: DisputeReason;
    description: string;
    evidence: IDisputeEvidence[];
    previousTransactionStatus: DisputableOrderStatus;
    status: DisputeStatus;
    respondBy: Date;
    vendorResponse?: IDisputeVendorResponse;
    resolution?: IDisputeResolution;
    returnDetails?: IDisputeReturn;
    events: IDisputeEvent[];
}

export type IDisputeRecord = IDisputeInterface & {
    _id: Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
};