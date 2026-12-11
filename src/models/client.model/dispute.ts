import { Schema, model } from "mongoose";
import { DISPUTE_STATUSES, IDisputeInterface } from "../../interface/client.interface/dispute";

const disputeSchema = new Schema<IDisputeInterface>({
    businessId: { type: Schema.Types.ObjectId, ref: "businesses", required: true, index: true },
    transactionId: { type: Schema.Types.ObjectId, ref: "transactions", required: true, index: true },
    reason: { type: String, required: true, trim: true },
    status: { type: String, required: true, enum: DISPUTE_STATUSES, default: "pending request" },
    evidence: [{ url: { type: String, required: true }, public_id: { type: String, required: true } }]
}, {
    timestamps: true,
    versionKey: false
});

disputeSchema.index({ businessId: 1, status: 1, createdAt: -1 });

disputeSchema.index(
    { trackingId: 1 },
    { unique: true, partialFilterExpression: { trackingId: { $type: "string" } } }
);

const disputeModel = model<IDisputeInterface>("disputes", disputeSchema);

export default disputeModel;
