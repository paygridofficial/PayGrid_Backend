import { QueryFilter, Types, UpdateQuery } from "mongoose";
import {
  ITransactionInitializationRequest,
  IPaymentInitializationResponse,
  ITransactionInterface,
  IPaymentVerificationResponse,
  IPaymentWebhookPayload,
  PAYMENT_STATUSES,
  PaymentSource,
  PaymentStatus,
  IVerifyTracking,
  IShippedInterface,
} from "../../interface/business.interface/transaction";
import { transactionRepository } from "../../repositories/business.repo/transaction";
import { walletRepository } from "../../repositories/business.repo/wallet";
import { businessRepository } from "../../repositories/auth.repo/auth";
import { brevoEmailService } from "../../utils/brevo";
import { runInTransaction } from "../../utils/dbTransaction";
import logger from "../../utils/logger";
import { generateOtp, generateReference, generateTrackingId } from "../../helper/generators";
import { formatPhone, toTitleCase } from "../../helper/titleCase";
import { paymentService } from "../../services/business.sevice/payment";
import appSettings from "../../config/environment";
import { deleteCachedData, getCachedData, setCachedData } from "../../config/redis";

const statusError = (message: string, statusCode: number) =>
  Object.assign(new Error(message), { statusCode });

export class TransactionService {
  private buildVerificationResponse(record: ITransactionInterface): IPaymentVerificationResponse {
    return {
      reference: record.reference,
      trackingId: record?.trackingId || "",
      paymentStatus: record.status,
      amount: record.amount,
      currency: record.currency,
      ...(record.paidAt ? { paidAt: record.paidAt } : {}),
      ...(record.failureReason ? { failureReason: record.failureReason } : {}),
    };
  }

  private async alertBusiness(record: ITransactionInterface): Promise<void> {
    try {
      const business = await businessRepository.findById(record.businessId.toString());
      if (!business) return;

      await brevoEmailService.sendBusinessPaymentAlertEmail({
        email: business.email,
        name: business.name,
        customerName: record.client_name,
        amount: record.amount,
        currency: record.currency,
        reference: record.reference,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error("Failed to send business payment alert.", { reference: record.reference, error: message });
    }
  }

  private async sendOutNotification(reference: string): Promise<void> {
    const current = await transactionRepository.findReference(reference);
    if (!current || current.status === "pending") return;
    const status = current.status as "successful" | "failed";

    const record = await transactionRepository.claimNotification(reference, status);
    if (!record) return;

    try {
      if (status === "successful") {
        if (!record.trackingId || !record.delivery_code) {
          throw new Error("Tracking ID or delivery code is missing.");
        }

        await brevoEmailService.sendPaymentSuccessEmail({
          email: record.client_email,
          name: record.client_name,
          amount: record.amount,
          currency: record.currency,
          reference: record.reference,
          trackingId: record.trackingId,
          deliveryCode: record.delivery_code,
        });

        await this.alertBusiness(record);
      } else {
        await brevoEmailService.sendPaymentFailureEmail({
          email: record.client_email,
          name: record.client_name,
          amount: record.amount,
          currency: record.currency,
          reference: record.reference,
          failureReason: record.failureReason,
        });
      }

      await transactionRepository.markNotificationSent(reference);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await transactionRepository.markNotificationFailed(reference, message);
      logger.error("Failed to send payment outcome email.", { reference, paymentStatus: status, error: message });
    }
  }

  private replayInitialization(record: ITransactionInterface): IPaymentInitializationResponse {
    if (record.status === "pending" && record.checkoutUrl) {
      return { reference: record.reference, checkout_url: record.checkoutUrl, paymentStatus: "pending" };
    }
    if (record.status === "pending") {
      throw statusError("Payment is being started. Please try again in a moment.", 409);
    }
    throw statusError("This payment link has already been used.", 409);
  }

  async initializePayment(request: ITransactionInitializationRequest): Promise<IPaymentInitializationResponse> {
    const amount = Number(request.amount);
    const charge = appSettings.kora.service_charge;
    if (!Number.isFinite(amount) || amount <= 0) throw new Error("Amount must be greater than zero.");
    if (!Types.ObjectId.isValid(request.businessId)) throw new Error("Invalid business.");

    const email = request.client_email.trim().toLowerCase();
    const name = toTitleCase(request.client_name);
    const phone = formatPhone(request.client_phone);
    const reference = request.reference ?? (await generateReference());

    const existing = await transactionRepository.findReference(reference);
    if (existing) return this.replayInitialization(existing);

    try {
      await transactionRepository.create({
        businessId: new Types.ObjectId(request.businessId),
        client_name: name,
        client_email: email,
        client_phone: phone,
        courrier_name: request.courrier_name || '',
        courrier_phone: request.courrier_phone || '',
        amount,
        currency: request.currency,
        reference,
        item: request.item,
        duration: request.duration,
        status: "pending",
        transactionStatus: "awaiting_payment",
        gatewayStatus: "pending",
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        const created = await transactionRepository.findReference(reference);
        if (created) return this.replayInitialization(created);
      }
      throw error;
    }

    let checkoutUrl: string;
    try {
      ({ checkoutUrl } = await paymentService.initialize({
        reference,
        amount: amount + charge,
        currency: request.currency,
        customer: { name, email },
      }));
    } catch (error) {
      await transactionRepository.deletePendingByReference(reference);
      throw error;
    }

    await transactionRepository.setCheckoutUrl(reference, checkoutUrl);

    logger.info("Payment initialized successfully.", { reference, businessId: request.businessId });
    return { reference, checkout_url: checkoutUrl, paymentStatus: "pending" };
  }

  private async settleSuccessfulPayment(
    existing: ITransactionInterface,
    allowedCurrent: PaymentStatus[],
    update: UpdateQuery<ITransactionInterface>
  ): Promise<void> {
    const settled = await runInTransaction(async (session) => {
      const updated = await transactionRepository.updateStatusByReference(
        existing.reference,
        allowedCurrent,
        update,
        session
      );

      if (!updated) return false;

      await walletRepository.creditPending(updated.businessId.toString(), updated.amount, session);
      return true;
    });

    if (settled) {
      logger.info("Payment settled and funds held in escrow.", {
        reference: existing.reference,
        businessId: existing.businessId.toString(),
      });
    }
  }

  async confirmPayment(reference: string, source: PaymentSource): Promise<IPaymentVerificationResponse> {
    const existing = await transactionRepository.findReference(reference);
    if (!existing) throw new Error("Transaction record not found.");

    if (existing.status !== "successful") {
      const result = await paymentService.verify(reference);
      const totalCharged = existing.amount + appSettings.kora.service_charge
      if (result.status === "successful" && result.amount !== undefined && result.amount !== totalCharged) {
        logger.error("Paid amount does not match the transaction.", {
          reference,
          expected: existing.amount,
          received: result.amount,
        });
        throw new Error("Payment amount does not match the transaction.");
      }

      const allowedCurrent: PaymentStatus[] = result.status === "pending" ? ["pending"] : ["pending", "failed"];

      const update: UpdateQuery<ITransactionInterface> = {
        $set: {
          status: result.status,
          gatewayStatus: result.gatewayStatus,
          ...(result.status === "successful"
            ? {
              transactionStatus: "paid",
              paidAt: new Date(),
              trackingId: await generateTrackingId(),
              delivery_code: await generateOtp(),
            }
            : {}),
          ...(result.status === "failed" ? { failureReason: result.failureReason } : {}),
        },
        ...(result.status !== "failed" ? { $unset: { failureReason: "" } } : {}),
      };

      if (result.status === "successful") {
        await this.settleSuccessfulPayment(existing, allowedCurrent, update);
      } else {
        await transactionRepository.updateStatusByReference(reference, allowedCurrent, update);
      }
    }

    await this.sendOutNotification(reference);
    const refreshed = await transactionRepository.findReference(reference);
    if (!refreshed) throw new Error("Transaction record not found.");

    logger.info("Payment confirmation completed.", { reference, source, paymentStatus: refreshed.status });
    return this.buildVerificationResponse(refreshed);
  }

  async processWebhook(payload: IPaymentWebhookPayload): Promise<IPaymentVerificationResponse> {
    return this.confirmPayment(payload.data.reference, "webhook");
  }

  async getAll(
    businessId: string,
    options: { status?: unknown; offset: number; limit: number }
  ): Promise<{ items: ITransactionInterface[]; total: number }> {
    const filter: QueryFilter<ITransactionInterface> = { businessId };

    if (typeof options.status === "string" && PAYMENT_STATUSES.includes(options.status as PaymentStatus)) {
      filter.status = options.status as PaymentStatus;
    }

    return transactionRepository.findAll(filter, { offset: options.offset, limit: options.limit });
  }

  async getOne(id: string, businessId: string): Promise<ITransactionInterface> {
    const transaction = await transactionRepository.findOneForBusiness(id, businessId);
    if (!transaction) throw statusError("Transaction not found.", 404);
    return transaction;
  }

  async shipOrder(data: IShippedInterface, transactionId: string, businessId: string): Promise<ITransactionInterface> {
    const existing = await transactionRepository.findOneForBusiness(transactionId, businessId);
    if (!existing) throw statusError("Transaction not found.", 404);
    if (existing.status !== "successful") throw statusError("Payment has not been completed for this order.", 409);
    if (existing.transactionStatus === "shipped" || existing.transactionStatus === "delivered") throw statusError("This order has already been marked as shipped.", 409);
    if (existing.transactionStatus === "disputed") throw statusError("This order can not be shipped at this point.", 409);
    const shipped = await transactionRepository.markedAsShipped(data, transactionId, businessId);
    if (!shipped) throw statusError("This order cannot be marked as shipped.", 409);
    return shipped;
  }

  async getOneByTrackingId(request: { trackingId: string }): Promise<{ client_name: string; client_email: string }> {
    const transaction = await transactionRepository.findTrackingId(request.trackingId.toUpperCase());
    if (!transaction) throw statusError("Transaction not found.", 404);
    const cacheKey = `${appSettings.cashedKey}${transaction.client_email}`;
    const otp = await generateOtp();
    await setCachedData(cacheKey, otp, 600);
    await brevoEmailService.sendTrackingOtpEmail(transaction.client_email, otp, transaction.client_name);
    return { client_name: transaction.client_name, client_email: transaction.client_email };
  }

  async verifyTracking(request: IVerifyTracking): Promise<ITransactionInterface> {
    const normalizedEmail = request.email.trim().toLowerCase();
    const otp = request.otp;
    const transaction = await transactionRepository.findEmail(normalizedEmail);
    if (!transaction) throw new Error("Transaction for this client does not exist.");
    const cacheKey = `${appSettings.cashedKey}${normalizedEmail}`;
    const cachedOtp = await getCachedData(cacheKey);
    if (otp !== cachedOtp) throw new Error("Otp expired or invalid.");
    await deleteCachedData(cacheKey);
    logger.info(`Email verified successfully`);
    return transaction;
  }
}

export const transactionService = new TransactionService();
