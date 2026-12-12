import { ClientSession, QueryFilter, Types } from "mongoose";
import disputeModel from "../../models/client.model/dispute";
import {
  IDisputeEvidence,
  IDisputeInterface,
  IDisputeRecord,
  IDisputeResolution,
  OPEN_DISPUTE_STATUSES,
  ReturnCondition,
} from "../../interface/client.interface/dispute";

const VENDOR_ORDER_FIELDS = "reference trackingId amount currency client_name client_email item transactionStatus";
const ADMIN_ORDER_FIELDS = `${VENDOR_ORDER_FIELDS} client_phone refundedAmount`;

class DisputeRepository {
  async create(payload: IDisputeInterface, session?: ClientSession): Promise<IDisputeRecord> {
    const [dispute] = await disputeModel.create([payload], { session });
    return dispute.toObject<IDisputeRecord>();
  }

  async findByReference(reference: string): Promise<IDisputeRecord | null> {
    const dispute = await disputeModel.findOne({ reference }).lean<IDisputeRecord>().exec();
    return dispute ?? null;
  }

  async findById(id: string): Promise<IDisputeRecord | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    const dispute = await disputeModel.findById(id).lean<IDisputeRecord>().exec();
    return dispute ?? null;
  }

  async findAll(
    filter: QueryFilter<IDisputeInterface>,
    sort: Record<string, 1 | -1>,
    pagination: { offset: number; limit: number },
    includePhone: boolean
  ): Promise<{ items: IDisputeRecord[]; total: number }> {
    const query = disputeModel
      .find(filter)
      .populate("transactionId", includePhone ? ADMIN_ORDER_FIELDS : VENDOR_ORDER_FIELDS);

    if (!includePhone) query.select("-phone");

    const [items, total] = await Promise.all([
      query.sort(sort).skip(pagination.offset).limit(pagination.limit).lean<IDisputeRecord[]>().exec(),
      disputeModel.countDocuments(filter),
    ]);

    return { items, total };
  }

  async findOneForBusiness(id: string, businessId: string): Promise<IDisputeRecord | null> {
    if (!Types.ObjectId.isValid(id)) return null;

    const dispute = await disputeModel
      .findOne({ _id: id, businessId })
      .select("-phone")
      .populate("transactionId", VENDOR_ORDER_FIELDS)
      .lean<IDisputeRecord>()
      .exec();

    return dispute ?? null;
  }

  async findOneForAdmin(id: string): Promise<IDisputeRecord | null> {
    if (!Types.ObjectId.isValid(id)) return null;

    const dispute = await disputeModel
      .findById(id)
      .populate("transactionId", ADMIN_ORDER_FIELDS)
      .lean<IDisputeRecord>()
      .exec();

    return dispute ?? null;
  }

  async addVendorReply(
    id: string,
    businessId: string,
    reply: { message: string; evidence: IDisputeEvidence[] },
    now: Date
  ): Promise<IDisputeRecord | null> {
    if (!Types.ObjectId.isValid(id)) return null;

    const dispute = await disputeModel
      .findOneAndUpdate(
        { _id: id, businessId, status: "awaiting_vendor", respondBy: { $gt: now } },
        {
          $set: {
            status: "under_review",
            vendorResponse: { message: reply.message, evidence: reply.evidence, respondedAt: now },
          },
          $push: { events: { type: "vendor_replied", at: now, by: "vendor", actorId: businessId } },
        },
        { returnDocument: "after" }
      )
      .select("-phone")
      .lean<IDisputeRecord>()
      .exec();

    return dispute ?? null;
  }

  async resolveIfOpen(
    id: string,
    resolution: IDisputeResolution,
    session?: ClientSession
  ): Promise<IDisputeRecord | null> {
    const dispute = await disputeModel
      .findOneAndUpdate(
        { _id: id, status: { $in: [...OPEN_DISPUTE_STATUSES] } },
        {
          $set: { status: "resolved", resolution },
          $push: { events: { type: "resolved", at: resolution.resolvedAt, by: "admin" } },
        },
        { returnDocument: "after", session }
      )
      .select("-phone")
      .lean<IDisputeRecord>()
      .exec();

    return dispute ?? null;
  }

  async requireReturn(
    id: string,
    data: { reason: string; returnAddress: string; buyerDeadline: Date },
    now: Date
  ): Promise<IDisputeRecord | null> {
    if (!Types.ObjectId.isValid(id)) return null;

    const dispute = await disputeModel
      .findOneAndUpdate(
        { _id: id, status: { $in: ["awaiting_vendor", "under_review"] } },
        {
          $set: {
            status: "return_requested",
            returnDetails: {
              status: "requested",
              requestReason: data.reason,
              requestedAt: now,
              returnAddress: data.returnAddress,
              buyerDeadline: data.buyerDeadline,
            },
          },
          $push: { events: { type: "return_requested", at: now, by: "admin" } },
        },
        { returnDocument: "after" }
      )
      .select("-phone")
      .lean<IDisputeRecord>()
      .exec();

    return dispute ?? null;
  }

  async submitReturn(
    id: string,
    data: {
      courierName: string;
      courierPhone: string;
      waybill: string;
      receiptPhoto: IDisputeEvidence[];
      packingProof: IDisputeEvidence[];
      vendorDeadline: Date;
    },
    now: Date
  ): Promise<IDisputeRecord | null> {
    if (!Types.ObjectId.isValid(id)) return null;

    const dispute = await disputeModel
      .findOneAndUpdate(
        { _id: id, status: "return_requested" },
        {
          $set: {
            status: "return_in_transit",
            "returnDetails.status": "in_transit",
            "returnDetails.courierName": data.courierName,
            "returnDetails.courierPhone": data.courierPhone,
            "returnDetails.waybill": data.waybill,
            "returnDetails.receiptPhoto": data.receiptPhoto,
            "returnDetails.packingProof": data.packingProof,
            "returnDetails.codeAttempts": 0,
            "returnDetails.shippedAt": now,
            "returnDetails.vendorDeadline": data.vendorDeadline,
          },
          $push: { events: { type: "return_shipped", at: now, by: "buyer" } },
        },
        { returnDocument: "after" }
      )
      .select("-phone")
      .lean<IDisputeRecord>()
      .exec();

    return dispute ?? null;
  }

  async bumpReturnAttempt(id: string, businessId: string, maxAttempts: number): Promise<IDisputeRecord | null> {
    if (!Types.ObjectId.isValid(id)) return null;

    const dispute = await disputeModel
      .findOneAndUpdate(
        {
          _id: id,
          businessId,
          status: "return_in_transit",
          "returnDetails.codeAttempts": { $lt: maxAttempts },
        },
        { $inc: { "returnDetails.codeAttempts": 1 } },
        { returnDocument: "after" }
      )
      .select("-phone")
      .lean<IDisputeRecord>()
      .exec();

    return dispute ?? null;
  }

  async completeReturn(
    id: string,
    businessId: string,
    data: { condition: ReturnCondition; message?: string; evidence: IDisputeEvidence[] },
    now: Date
  ): Promise<IDisputeRecord | null> {
    if (!Types.ObjectId.isValid(id)) return null;

    const received = data.condition === "as_expected";

    const dispute = await disputeModel
      .findOneAndUpdate(
        { _id: id, businessId, status: "return_in_transit" },
        {
          $set: {
            status: received ? "return_received" : "return_rejected",
            "returnDetails.status": received ? "received" : "rejected",
            "returnDetails.receivedAt": now,
            "returnDetails.vendorCondition": data.condition,
            "returnDetails.vendorMessage": data.message ?? "",
            "returnDetails.vendorEvidence": data.evidence,
            "returnDetails.vendorReportedAt": now,
          },
          $push: {
            events: {
              type: received ? "return_received" : "return_rejected",
              at: now,
              by: "vendor",
              actorId: businessId,
            },
          },
        },
        { returnDocument: "after" }
      )
      .select("-phone")
      .lean<IDisputeRecord>()
      .exec();

    return dispute ?? null;
  }

  async markNotReceived(
    id: string,
    businessId: string,
    data: { message: string; evidence: IDisputeEvidence[] },
    now: Date
  ): Promise<IDisputeRecord | null> {
    if (!Types.ObjectId.isValid(id)) return null;

    const dispute = await disputeModel
      .findOneAndUpdate(
        { _id: id, businessId, status: "return_in_transit" },
        {
          $set: {
            status: "return_not_received",
            "returnDetails.status": "not_received",
            "returnDetails.vendorCondition": "not_received",
            "returnDetails.vendorMessage": data.message,
            "returnDetails.vendorEvidence": data.evidence,
            "returnDetails.vendorReportedAt": now,
          },
          $push: { events: { type: "return_not_received", at: now, by: "vendor", actorId: businessId } },
        },
        { returnDocument: "after" }
      )
      .select("-phone")
      .lean<IDisputeRecord>()
      .exec();

    return dispute ?? null;
  }
}

export const disputeRepository = new DisputeRepository();