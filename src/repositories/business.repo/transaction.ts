import { ClientSession, UpdateQuery } from "mongoose";
import transactionModel from "../../models/business.model/transaction";
import { ITransactionInterface, PaymentStatus } from "../../interface/business.interface/transaction";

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

  async create(payload: Omit<ITransactionInterface, "emailNotificationStatus">) {
    const data = await transactionModel.create(payload);
    return data;
  }

  async setCheckoutUrl(reference: string, checkoutUrl: string): Promise<void> {
    await transactionModel.updateOne({ reference }, { $set: { checkoutUrl } }).exec();
  }

  // Only removes a record that is still pending, never one that was paid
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
      .findOneAndUpdate({ reference, status: { $in: allowedCurrent } }, update, { new: true, session })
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
        { new: true }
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
}

export const transactionRepository = new TransactionRepository();
