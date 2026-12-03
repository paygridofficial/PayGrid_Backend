import axios from "axios";
import appSettings from "../config/environment";
import logger from "../utils/logger";
import {
  IGatewayInitializeResponse,
  IGatewayPayload,
  IGatewayVerifyResponse,
} from "../interface/business.interface/transaction";

const authHeaders = () => ({
  Authorization: `Bearer ${appSettings.kora.secretKey}`,
  "Content-Type": "application/json",
  Accept: "application/json",
});

const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    return String(error.response?.data?.message ?? error.message);
  }

  return error instanceof Error ? error.message : "Unknown payment gateway error";
};

export const handlePayment = async (payload: IGatewayPayload): Promise<IGatewayInitializeResponse> => {
  if (!appSettings.kora.checkoutUrl || !appSettings.kora.secretKey) {
    logger.error("Payment gateway is not configured correctly.", {
      provider: "kora",
      hasCheckoutUrl: Boolean(appSettings.kora.checkoutUrl),
      hasSecretKey: Boolean(appSettings.kora.secretKey),
    });
    throw new Error("Payment gateway is not configured correctly.");
  }

  try {
    const { data } = await axios.post<IGatewayInitializeResponse>(
      appSettings.kora.checkoutUrl,
      payload,
      { headers: authHeaders(), timeout: 15000 }
    );

    return data;
  } catch (error: unknown) {
    logger.error("Error handling payment.", {
      provider: "kora",
      reference: payload.reference,
      error: getErrorMessage(error),
    });

    throw new Error("Unable to initialize payment at the moment.", { cause: getErrorMessage(error) });
  }
};

export const verifyPayment = async (reference: string): Promise<IGatewayVerifyResponse> => {
  if (!appSettings.kora.verifyUrl || !appSettings.kora.secretKey) {
    logger.error("Payment gateway verification is not configured correctly.", {
      provider: "kora",
      hasVerifyUrl: Boolean(appSettings.kora.verifyUrl),
      hasSecretKey: Boolean(appSettings.kora.secretKey),
    });
    throw new Error("Payment gateway verification is not configured correctly.");
  }

  try {
    const { data } = await axios.get<IGatewayVerifyResponse>(
      `${appSettings.kora.verifyUrl}/${encodeURIComponent(reference)}`,
      { headers: authHeaders(), timeout: 15000 }
    );

    return data;
  } catch (error: unknown) {
    logger.error("Error verifying payment.", {
      provider: "kora",
      reference,
      error: getErrorMessage(error),
    });

    throw new Error("Unable to verify payment at the moment.", { cause: getErrorMessage(error) });
  }
};
