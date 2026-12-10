import { ClientSession, QueryFilter, Types, UpdateQuery } from "mongoose";
import payoutModel from "../../models/business.model/payout";
import { IPayoutInterface, PayoutStatus } from "../../interface/business.interface/payout";

class PayoutRepository {
  async create(payload: IPayoutInterface, session?: ClientSession): Promise<IPayoutInterface> {
    const [doc] = await payoutModel.create([payload], { session });
    if (!doc) throw new Error("Unable to create payout record.");
    return doc.toObject() as IPayoutInterface;
  }

  async findByReference(reference: string): Promise<IPayoutInterface | null> {
    return payoutModel.findOne({ reference }).lean<IPayoutInterface>().exec();
  }

  async findOneForBusiness(id: string, businessId: string): Promise<IPayoutInterface | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    return payoutModel.findOne({ _id: id, businessId }).lean<IPayoutInterface>().exec();
  }

  async findAll(
    filter: QueryFilter<IPayoutInterface>,
    pagination: { offset: number; limit: number }
  ): Promise<{ items: IPayoutInterface[]; total: number }> {
    const [items, total] = await Promise.all([
      payoutModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(pagination.offset)
        .limit(pagination.limit)
        .lean<IPayoutInterface[]>()
        .exec(),
      payoutModel.countDocuments(filter).exec(),
    ]);

    return { items, total };
  }

  async updateStatusByReference(
    reference: string,
    allowedCurrent: PayoutStatus[],
    update: UpdateQuery<IPayoutInterface>,
    session?: ClientSession
  ): Promise<IPayoutInterface | null> {
    return payoutModel
      .findOneAndUpdate(
        { reference, status: { $in: allowedCurrent } },
        update,
        { new: true, session }
      )
      .lean<IPayoutInterface>()
      .exec();
  }
}

export const payoutRepository = new PayoutRepository();
