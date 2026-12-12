import { Schema, model } from "mongoose";
import {
    DISPUTE_EVENT_TYPES,
    DISPUTE_STATUSES,
    DISPUTE_ACTORS,
    DISPUTE_OUTCOMES,
    RETURN_CONDITIONS,
    RETURN_STATUSES,
    IDisputeInterface,
} from "../../interface/client.interface/dispute";

const evidenceSchema = new Schema(
    {
        url: { type: String, required: true },
        public_id: { type: String, required: true },
        resource_type: { type: String, enum: ["image", "video"], default: "image" },
    },
    { _id: false }
);

const eventSchema = new Schema(
    {
        type: { type: String, enum: DISPUTE_EVENT_TYPES, required: true },
        at: { type: Date, required: true },
        by: { type: String, enum: DISPUTE_ACTORS, required: true },
        actorId: { type: String },
    },
    { _id: false }
);

const returnSchema = new Schema(
    {
        status: { type: String, enum: RETURN_STATUSES, required: true },
        requestReason: { type: String, required: true },
        requestedAt: { type: Date, required: true },
        returnAddress: { type: String, required: true },
        buyerDeadline: { type: Date, required: true },
        vendorDeadline: { type: Date },
        courierName: { type: String },
        courierPhone: { type: String },
        waybill: { type: String },
        receiptPhoto: { type: [evidenceSchema], default: undefined },
        packingProof: { type: [evidenceSchema], default: undefined },
        codeAttempts: { type: Number, default: 0 },
        shippedAt: { type: Date },
        receivedAt: { type: Date },
        vendorCondition: { type: String, enum: [...RETURN_CONDITIONS, "not_received"] },
        vendorMessage: { type: String },
        vendorEvidence: { type: [evidenceSchema], default: undefined },
        vendorReportedAt: { type: Date },
    },
    { _id: false }
);

const disputeSchema = new Schema<IDisputeInterface>({
    businessId: { type: Schema.Types.ObjectId, ref: "businesses", required: true, index: true },
    transactionId: { type: Schema.Types.ObjectId, ref: "transactions", required: true, index: true },
    reference: { type: String, required: true, index: true },
    phone: { type: String, required: true },
    reason: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    evidence: { type: [evidenceSchema], default: [] },
    previousTransactionStatus: { type: String, required: true },
    status: { type: String, required: true, enum: DISPUTE_STATUSES, default: "pending request" },
    respondBy: { type: Date, required: true },
    vendorResponse: {
        type: new Schema(
            {
                message: { type: String, required: true },
                evidence: { type: [evidenceSchema], default: [] },
                respondedAt: { type: Date, required: true },
            },
            { _id: false }
        ),
    },
    resolution: {
        type: new Schema(
            {
                outcome: { type: String, enum: DISPUTE_OUTCOMES, required: true },
                refundAmount: { type: Number, required: true },
                reason: { type: String, required: true },
                resolvedAt: { type: Date, required: true },
                moneyMovement: { type: String, enum: ["simulated"], required: true },
            },
            { _id: false }
        ),
    },
    returnDetails: { type: returnSchema },
    events: { type: [eventSchema], default: [] },
}, {
    timestamps: true,
    versionKey: false
});

disputeSchema.index({ businessId: 1, status: 1, createdAt: -1 });

const disputeModel = model<IDisputeInterface>("disputes", disputeSchema);

export default disputeModel;