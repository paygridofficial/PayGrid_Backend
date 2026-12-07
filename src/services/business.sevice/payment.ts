import appSettings from "../../config/environment";
import { handlePayment, verifyPayment } from "../../helper/kora";
import {
  IGatewayPayload,
  IPaymentCheckout,
  IPaymentVerification,
  PaymentStatus,
} from "../../interface/business.interface/transaction";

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

const resolveFailureReason = (payload: { message?: string; narration?: string; status?: string }): string =>
  payload.message?.trim() || payload.narration?.trim() || payload.status?.trim() || "Payment failed";

export class PaymentService {
  private buildPaymentUrls() {
    const baseApiUrl = appSettings.api.baseUrl.replace(/\/+$/, "");
    const redirectUrl = appSettings.api.redirectUrl.replace(/\/+$/, "");

    return {
      redirectUrl: `${redirectUrl}/api/v1/transactions/verify`,
      notificationUrl: `${baseApiUrl}/api/v1/transactions/webhook`,
    };
  }

  async initialize(input: {
    reference: string;
    amount: number;
    currency: string;
    customer: { name: string; email: string };
  }): Promise<IPaymentCheckout> {
    const urls = this.buildPaymentUrls();

    const payload: IGatewayPayload = {
      amount: input.amount,
      currency: input.currency,
      reference: input.reference,
      customer: input.customer,
      redirect_url: urls.redirectUrl,
      notification_url: urls.notificationUrl,
    };

    const result = await handlePayment(payload);
    const checkoutUrl = result?.data?.checkout_url;
    if (!checkoutUrl) throw new Error("Payment gateway did not return a checkout URL.");

    return { reference: input.reference, checkoutUrl };
  }

  async verify(reference: string): Promise<IPaymentVerification> {
    const result = await verifyPayment(reference);
    const gatewayStatus = String(result?.data?.status ?? "pending");
    const status = normalizePaymentStatus(gatewayStatus);

    const amount = Number(result?.data?.amount);

    return {
      reference,
      status,
      gatewayStatus,
      ...(Number.isFinite(amount) ? { amount } : {}),
      ...(result?.data?.currency ? { currency: result.data.currency } : {}),
      ...(status === "failed"
        ? {
            failureReason: resolveFailureReason({
              status: gatewayStatus,
              message: typeof result?.message === "string" ? result.message : undefined,
              narration: typeof result?.data?.narration === "string" ? result.data.narration : undefined,
            }),
          }
        : {}),
    };
  }
}

export const paymentService = new PaymentService();
