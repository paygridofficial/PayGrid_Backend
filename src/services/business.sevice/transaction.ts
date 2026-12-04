import { Types, UpdateQuery } from "mongoose";
import {
  ITransactionInitializationRequest,
  IPaymentInitializationResponse,
  ITransactionInterface,
  IPaymentVerificationResponse,
  IPaymentWebhookPayload,
  PaymentSource,
  PaymentStatus,
} from "../../interface/business.interface/transaction";
import { paymentRepository } from "../../repositories/business.repo/transaction";
import { businessRepository } from "../../repositories/auth.repo/auth";
import { paymentService } from "./payment";
import { brevoEmailService } from "../../utils/brevo";
import logger from "../../utils/logger";
import { generateOtp, generateReference, generateTrackingId } from "../../helper/generators";
import { toTitleCase } from "../../helper/titleCase";

export class TransactionService {
  private buildVerificationResponse(record: ITransactionInterface): IPaymentVerificationResponse {
    return {
      reference: record.reference,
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
    const current = await paymentRepository.findReference(reference);
    if (!current || current.status === "pending") return;
    const status = current.status as "successful" | "failed";

    const record = await paymentRepository.claimNotification(reference, status);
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

      await paymentRepository.markNotificationSent(reference);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await paymentRepository.markNotificationFailed(reference, message);
      logger.error("Failed to send payment outcome email.", { reference, paymentStatus: status, error: message });
    }
  }

  async initializePayment(request: ITransactionInitializationRequest): Promise<IPaymentInitializationResponse> {
    const amount = Number(request.amount);
    if (!Number.isFinite(amount) || amount <= 0) throw new Error("Amount must be greater than zero.");
    if (!Types.ObjectId.isValid(request.businessId)) throw new Error("Invalid business.");

    const email = request.client_email.trim().toLowerCase();
    const name = toTitleCase(request.client_name);
    const reference = await generateReference();

    const { checkoutUrl } = await paymentService.initialize({
      reference,
      amount,
      currency: request.currency,
      customer: { name, email },
    });

    await paymentRepository.create({
      businessId: new Types.ObjectId(request.businessId),
      client_name: name,
      client_email: email,
      amount,
      currency: request.currency,
      reference,
      status: "pending",
      gatewayStatus: "pending",
    });

    logger.info("Payment initialized successfully.", { reference, businessId: request.businessId });
    return { reference, checkout_url: checkoutUrl, paymentStatus: "pending" };
  }

  async confirmPayment(reference: string, source: PaymentSource): Promise<IPaymentVerificationResponse> {
    const existing = await paymentRepository.findReference(reference);
    if (!existing) throw new Error("Transaction record not found.");

    if (existing.status !== "successful") {
      const result = await paymentService.verify(reference);

      if (result.status === "successful" && result.amount !== undefined && result.amount !== existing.amount) {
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
                paidAt: new Date(),
                trackingId: await generateTrackingId(),
                delivery_code: await generateOtp(),
              }
            : {}),
          ...(result.status === "failed" ? { failureReason: result.failureReason } : {}),
        },
        ...(result.status !== "failed" ? { $unset: { failureReason: "" } } : {}),
      };

      await paymentRepository.updateStatusByReference(reference, allowedCurrent, update);
    }

    await this.sendOutNotification(reference);
    const refreshed = await paymentRepository.findReference(reference);
    if (!refreshed) throw new Error("Transaction record not found.");

    logger.info("Payment confirmation completed.", { reference, source, paymentStatus: refreshed.status });
    return this.buildVerificationResponse(refreshed);
  }

  async processWebhook(payload: IPaymentWebhookPayload): Promise<IPaymentVerificationResponse> {
    return this.confirmPayment(payload.data.reference, "webhook");
  }
}

export const transactionService = new TransactionService();
