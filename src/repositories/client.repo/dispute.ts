import { ClientSession, QueryFilter, Types } from "mongoose";
import disputeModel from "../../models/client.model/dispute";
import {
  IDisputeEvidence,
  IDisputeInterface,
  IDisputeRecord,
  IDisputeResolution,
  OPEN_DISPUTE_STATUSES,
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
        { new: true, session }
      )
      .select("-phone")
      .lean<IDisputeRecord>()
      .exec();

    return dispute ?? null;
  }
}

export const disputeRepository = new DisputeRepository();
