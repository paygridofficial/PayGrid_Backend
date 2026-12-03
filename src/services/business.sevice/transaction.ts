import { Types, UpdateQuery } from "mongoose";
import { IGatewayPayload, IPaymentInitializationRequest, IPaymentInitializationResponse, IPaymentInterface, IPaymentVerificationResponse, IPaymentWebhookPayload, PaymentSource, PaymentStatus } from "../../interface/business.interface/transaction";
import appSettings from "../../config/environment";
import { paymentRepository } from "../../repositories/business.repo/transaction";
import { brevoEmailService } from "../../utils/brevo";
import logger from "../../utils/logger";
import { generateReference } from "../../helper/generators";
import { handlePayment, verifyPayment } from "../../helper/payment";

const normalizePaymentStatus = (status: string | undefined): PaymentStatus => {
  switch (status?.trim().toLowerCase()) {
    case "success":
    case "successful":
    case "paid":
    case "charge.success":
      return "successful";
    case "failed":
    case "failure":
    case "declined":
    case "charge.failed":
    case "error":
      return "failed";
    default:
      return "pending";
  }
};

const resolveGatewayFailureReason = (payload: {
  message?: string;
  narration?: string;
  status?: string;
}): string => {
  return payload.message?.trim() || payload.narration?.trim() || payload.status?.trim() || "Payment failed";
};

const toTitleCase = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");

export class PaymentService {
  private buildPaymentUrls() {
    const baseApiUrl = appSettings.api.baseUrl.replace(/\/+$/, "");
    const redirectUrl = appSettings.api.redirectUrl.replace(/\/+$/, "");

    return {
      redirectUrl: `${redirectUrl}/verifypayment`,
      notificationUrl: `${baseApiUrl}/api/v1/payments/webhook`,
    };
  }

  private buildVerificationResponse(record: IPaymentInterface): IPaymentVerificationResponse {
    return {
      reference: record.reference,
      paymentStatus: record.status,
      amount: record.amount,
      currency: record.currency,
      ...(record.paidAt ? { paidAt: record.paidAt } : {}),
      ...(record.failureReason ? { failureReason: record.failureReason } : {}),
    };
  }

  private async sendOutNotification(reference: string): Promise<void> {
    const current = await paymentRepository.findReference(reference);
    if (!current || current.status === "pending") return;
    const status = current.status as "successful" | "failed";

    const record = await paymentRepository.claimNotification(reference, status);

    if (!record) {
      return;
    }

    try {
      if (status === "successful") {
        await brevoEmailService.sendPaymentSuccessEmail({
          email: record.client_email,
          name: record.client_name,
          amount: record.amount,
          currency: record.currency,
          reference: record.reference,
        });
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

  async initializePayment(request: IPaymentInitializationRequest): Promise<IPaymentInitializationResponse> {
    const amount = Number(request.amount);
    if (!Number.isFinite(amount) || amount <= 0) throw new Error("Amount must be greater than zero.");
    if (!Types.ObjectId.isValid(request.businessId)) throw new Error("Invalid business.");
    const email = request.client_email.trim().toLowerCase();
    const name = toTitleCase(request.client_name);
    const reference = await generateReference();
    const urls = this.buildPaymentUrls();

    const payload: IGatewayPayload = {
      amount,
      currency: request.currency,
      reference,
      customer: { name, email },
      redirect_url: urls.redirectUrl,
      notification_url: urls.notificationUrl,
    };

    const result = await handlePayment(payload);
    const checkoutUrl = result?.data?.checkout_url;
    if (!checkoutUrl) throw new Error("Payment gateway did not return a checkout URL.");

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
    if (!existing) throw new Error("Payment record not found.");

    if (existing.status !== "successful") {
      const result = await verifyPayment(reference);
      const gatewayStatus = String(result?.data?.status ?? "pending");
      const incoming = normalizePaymentStatus(gatewayStatus);
      const allowedCurrent: PaymentStatus[] = incoming === "pending" ? ["pending"] : ["pending", "failed"];

      const update: UpdateQuery<IPaymentInterface> = {
        $set: {
          status: incoming,
          gatewayStatus,
          ...(incoming === "successful" ? { paidAt: new Date() } : {}),
          ...(incoming === "failed"
            ? {
              failureReason: resolveGatewayFailureReason({
                status: gatewayStatus,
                message: typeof result?.message === "string" ? result.message : undefined,
                narration: typeof result?.data?.narration === "string" ? result.data.narration : undefined,
              }),
            }
            : {}),
        },
        ...(incoming !== "failed" ? { $unset: { failureReason: "" } } : {}),
      };

      await paymentRepository.updateStatusByReference(reference, allowedCurrent, update);
    }

    await this.sendOutNotification(reference);
    const refreshed = await paymentRepository.findReference(reference);
    if (!refreshed) throw new Error("Payment record not found.");

    logger.info("Payment confirmation completed.", { reference, source, paymentStatus: refreshed.status });
    return this.buildVerificationResponse(refreshed);
  }

  async processWebhook(payload: IPaymentWebhookPayload): Promise<IPaymentVerificationResponse> {
    return this.confirmPayment(payload.data.reference, "webhook");
  }
}

export const paymentService = new PaymentService();
