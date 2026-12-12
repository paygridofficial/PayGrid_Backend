import { ClientSession, QueryFilter, Types, UpdateQuery } from "mongoose";
import transactionModel from "../../models/business.model/transaction";
import { IShippedInterface, ITransactionInterface, PaymentStatus } from "../../interface/business.interface/transaction";

class TransactionRepository {
  async findById(id: string): Promise<ITransactionInterface | null> {
    const payment = await transactionModel.findById(id).exec();
    return payment ?? null;
  }

  async findEmail(email: string): Promise<ITransactionInterface | null> {
    const payment = await transactionModel.findOne({ client_email: email.toLowerCase() }).exec();
    return payment ?? null;
  }

  async findReference(reference: string): Promise<ITransactionInterface | null> {
    const payment = await transactionModel.findOne({ reference }).exec();
    return payment ?? null;
  }

  async findTrackingId(trackingId: string): Promise<ITransactionInterface | null> {
    const payment = await transactionModel.findOne({ trackingId }).exec();
    return payment ?? null;
  }

  async findDeliveryCode(reference: string, deliveryCode: string): Promise<ITransactionInterface | null> {
    const payment = await transactionModel.findOne({ reference, delivery_code: deliveryCode }).exec();
    return payment ?? null;
  }

  async findAll(
    filter: QueryFilter<ITransactionInterface>,
    pagination: { offset: number; limit: number }
  ): Promise<{ items: ITransactionInterface[]; total: number }> {
    const [items, total] = await Promise.all([
      transactionModel
        .find(filter)
        .select("-delivery_code -return_code")
        .sort({ createdAt: -1 })
        .skip(pagination.offset)
        .limit(pagination.limit)
        .lean<ITransactionInterface[]>()
        .exec(),
      transactionModel.countDocuments(filter),
    ]);

    return { items, total };
  }

  async findOneForBusiness(id: string, businessId: string): Promise<ITransactionInterface | null> {
    if (!Types.ObjectId.isValid(id)) return null;

    const transaction = await transactionModel
      .findOne({ _id: id, businessId })
      .select("-delivery_code -return_code")
      .lean<ITransactionInterface>()
      .exec();

    return transaction ?? null;
  }

  async setReturnCodeIfMissing(reference: string, code: string): Promise<void> {
    await transactionModel
      .updateOne(
        {
          reference,
          $or: [{ return_code: { $exists: false } }, { return_code: null }, { return_code: "" }],
        },
        { $set: { return_code: code } }
      )
      .exec();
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
    const payment = await transactionModel
      .findOneAndUpdate({ reference, status: { $in: allowedCurrent } }, update, { returnDocument: "after", session })
      .exec();
    return payment ?? null;
  }

  async claimNotification(
    reference: string,
    status: Extract<PaymentStatus, "successful" | "failed">
  ): Promise<ITransactionInterface | null> {
    const payment = await transactionModel
      .findOneAndUpdate(
        { reference, status, lastNotifiedPaymentStatus: { $ne: status } },
        { $set: { lastNotifiedPaymentStatus: status, emailNotificationStatus: "pending" } },
        { returnDocument: "after" }
      )
      .exec();
    return payment ?? null;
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

  async markedAsShipped(data: IShippedInterface, id: string, businessId: string): Promise<ITransactionInterface | null> {
    if (!Types.ObjectId.isValid(id)) return null;

    return transactionModel
      .findOneAndUpdate(
        { _id: id, businessId, status: "successful", transactionStatus: "paid" },
        { $set: { transactionStatus: "shipped", courrier_name: data.courrier_name, courrier_phone: data.courrier_phone } },
        { returnDocument: "after" }
      )
      .select("-delivery_code -return_code")
      .lean<ITransactionInterface>()
      .exec();
  }

  async setTransactionStatusByReference(
    reference: string,
    allowedCurrent: NonNullable<ITransactionInterface["transactionStatus"]>[],
    next: NonNullable<ITransactionInterface["transactionStatus"]>,
    session?: ClientSession,
    refundedAmount?: number
  ): Promise<(ITransactionInterface & { _id: Types.ObjectId }) | null> {
    const transaction = await transactionModel
      .findOneAndUpdate(
        { reference, transactionStatus: { $in: allowedCurrent } },
        { $set: { transactionStatus: next, ...(refundedAmount !== undefined ? { refundedAmount } : {}) } },
        { returnDocument: "after", session }
      )
      .lean<ITransactionInterface & { _id: Types.ObjectId }>()
      .exec();

    return transaction ?? null;
  }
}

export const transactionRepository = new TransactionRepository();