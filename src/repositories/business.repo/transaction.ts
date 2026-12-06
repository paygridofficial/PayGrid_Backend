import { ClientSession, UpdateQuery, type QueryFilter } from "mongoose";
import transactionModel from "../../models/business.model/transaction";
import { ITransactionInterface, PaymentStatus } from "../../interface/business.interface/transaction";

class TransactionRepository {
  async findById(id: string): Promise<ITransactionInterface | null> {
    const transaction = await transactionModel.findById(id).exec();
    return transaction ?? null;
  }

  async findOneForBusiness(id: string, businessId: string): Promise<ITransactionInterface | null> {
    const transaction = await transactionModel
      .findOne({ _id: id, businessId })
      .select("-delivery_code")
      .lean<ITransactionInterface>()
      .exec();
    return transaction ?? null;
  }

  async findAll(
    filter: QueryFilter<ITransactionInterface>,
    pagination: { offset: number; limit: number }
  ): Promise<{ items: ITransactionInterface[]; total: number }> {
    const [items, total] = await Promise.all([
      transactionModel
        .find(filter)
        .select("-delivery_code")
        .sort({ createdAt: -1 })
        .skip(pagination.offset)
        .limit(pagination.limit)
        .lean<ITransactionInterface[]>()
        .exec(),
      transactionModel.countDocuments(filter),
    ]);

    return { items, total };
  }

  async findEmail(email: string): Promise<ITransactionInterface | null> {
    const transaction = await transactionModel.findOne({ client_email: email.toLowerCase() }).exec();
    return transaction ?? null;
  }

  async findReference(reference: string): Promise<ITransactionInterface | null> {
    const transaction = await transactionModel.findOne({ reference }).exec();
    return transaction ?? null;
  }

  async findTrackingId(trackingId: string): Promise<ITransactionInterface | null> {
    const transaction = await transactionModel.findOne({ trackingId }).exec();
    return transaction ?? null;
  }

  async findDeliveryCode(reference: string, deliveryCode: string): Promise<ITransactionInterface | null> {
    const transaction = await transactionModel.findOne({ reference, delivery_code: deliveryCode }).exec();
    return transaction ?? null;
  }

  async create(payload: Omit<ITransactionInterface, "emailNotificationStatus">) {
    const data = await transactionModel.create(payload);
    return data;
  }

  async setCheckoutUrl(reference: string, checkoutUrl: string): Promise<void> {
    await transactionModel.updateOne({ reference }, { $set: { checkoutUrl } }).exec();
  }

  async deletePendingByReference(reference: string): Promise<void> {
    await transactionModel.deleteOne({ reference, status: "pending" }).exec();
  }

  async updateStatusByReference(
    reference: string,
    allowedCurrent: PaymentStatus[],
    update: UpdateQuery<ITransactionInterface>,
    session?: ClientSession
  ): Promise<ITransactionInterface | null> {
    const transaction = await transactionModel
      .findOneAndUpdate({ reference, status: { $in: allowedCurrent } }, update, { new: true, session })
      .exec();
    return transaction ?? null;
  }

  async claimNotification(
    reference: string,
    status: Extract<PaymentStatus, "successful" | "failed">
  ): Promise<ITransactionInterface | null> {
    const transaction = await transactionModel
      .findOneAndUpdate(
        { reference, status, lastNotifiedPaymentStatus: { $ne: status } },
        { $set: { lastNotifiedPaymentStatus: status, emailNotificationStatus: "pending" } },
        { new: true }
      )
      .exec();
    return transaction ?? null;
  }

  async markNotificationSent(reference: string): Promise<void> {
    await transactionModel
      .updateOne(
        { reference },
        {
          $set: { emailNotificationStatus: "sent", notificationSentAt: new Date() },
          $unset: { emailNotificationError: "" },
        }
      )
      .exec();
  }

  async markNotificationFailed(reference: string, error: string): Promise<void> {
    await transactionModel
      .updateOne(
        { reference },
        {
          $set: { emailNotificationStatus: "failed", emailNotificationError: error },
          $unset: { lastNotifiedPaymentStatus: "" },
        }
      )
      .exec();
  }
}

export const transactionRepository = new TransactionRepository();
