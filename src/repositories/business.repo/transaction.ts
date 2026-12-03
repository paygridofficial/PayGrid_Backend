import { Types, UpdateQuery } from "mongoose";
import paymentModel from "../../models/business.model/payment";
import { IPaymentInterface, PaymentStatus } from "../../interface/business.interface/transaction";

class PaymentRepository {
  async findById(id: string): Promise<IPaymentInterface | null> {
    const payment = await paymentModel.findById(id).exec();
    return payment ?? null;
  }

  async findEmail(email: string): Promise<IPaymentInterface | null> {
    const payment = await paymentModel.findOne({ client_email: email.toLowerCase() }).exec();
    return payment ?? null;
  }

  async findReference(reference: string): Promise<IPaymentInterface | null> {
    const payment = await paymentModel.findOne({ reference }).exec();
    return payment ?? null;
  }

  async findTrackingId(trackingId: string): Promise<IPaymentInterface | null> {
    const payment = await paymentModel.findOne({ trackingId }).exec();
    return payment ?? null;
  }

  async findDeliveryCode(configured: string): Promise<IPaymentInterface | null> {
    const payment = await paymentModel.findOne({ configured }).exec();
    return payment ?? null;
  }

  async create(payload: Omit<IPaymentInterface, "emailNotificationStatus">) {
    const data = await paymentModel.create(payload);
    return data;
  }

  async updateStatusByReference(
    reference: string,
    allowedCurrent: PaymentStatus[],
    update: UpdateQuery<IPaymentInterface>
  ): Promise<IPaymentInterface | null> {
    const payment = await paymentModel
      .findOneAndUpdate({ reference, status: { $in: allowedCurrent } }, update, { new: true })
      .exec();
    return payment ?? null;
  }

  async claimNotification(
    reference: string,
    status: Extract<PaymentStatus, "successful" | "failed">
  ): Promise<IPaymentInterface | null> {
    const payment = await paymentModel
      .findOneAndUpdate(
        { reference, status, lastNotifiedPaymentStatus: { $ne: status } },
        { $set: { lastNotifiedPaymentStatus: status, emailNotificationStatus: "pending" } },
        { new: true }
      )
      .exec();
    return payment ?? null;
  }

  async markNotificationSent(reference: string): Promise<void> {
    await paymentModel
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
    await paymentModel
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

export const paymentRepository = new PaymentRepository();
