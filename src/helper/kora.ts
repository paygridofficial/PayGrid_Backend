import axios from "axios";
import { createHmac, timingSafeEqual } from "node:crypto";
import appSettings from "../config/environment";
import logger from "../utils/logger";
import {
  IGatewayInitializeResponse,
  IGatewayPayload,
  IGatewayVerifyResponse,
} from "../interface/business.interface/transaction";
import { IBankResolveRequest, IBankResolveResponse, IKycInitializeRequest, IKycInitializeResponse } from "../interface/business.interface/kyc";
import { IPayoutInitializeResponse, IPayoutPayload, IPayoutVerifyResponse, IRefundInitializeResponse, IRefundPayload } from "../interface/business.interface/payout";


export const isValidKoraSignature = (data: unknown, signature: string | undefined): boolean => {
  if (!signature || !appSettings.kora.secretKey) return false;

  const expected = createHmac("sha256", appSettings.kora.secretKey)
    .update(JSON.stringify(data))
    .digest("hex");

  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
};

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
      status: axios.isAxiosError(error) ? error.response?.status : undefined,
      details: axios.isAxiosError(error) ? error.response?.data : undefined,
    });

    throw new Error("Unable to initialize payment at the moment.", { cause: error });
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


export const handleKyc = async (payload: IKycInitializeRequest): Promise<IKycInitializeResponse> => {
  if (!appSettings.kora.nin || !appSettings.kora.bvn || !appSettings.kora.secretKey) {
    logger.error("Payment gateway is not configured correctly.", {
      provider: "kora",
      hasNinUrl: Boolean(appSettings.kora.nin),
      hasBvnUrl: Boolean(appSettings.kora.bvn),
      hasSecretKey: Boolean(appSettings.kora.secretKey),
    });
    throw new Error("Payment gateway is not configured correctly.");
  }

  try {
    const { data } = await axios.post<IKycInitializeResponse>(
      payload.type === "NIN" ? appSettings.kora.nin : appSettings.kora.bvn,
      {
        id: payload.id,
        verification_consent: payload.verification_consent
      },
      { headers: authHeaders(), timeout: 15000 }
    );

    return data;
  } catch (error: unknown) {
    logger.error("Error handling kyc.", {
      provider: "kora",
      error: getErrorMessage(error),
    });

    throw new Error("Unable to verify kyc at the moment.", { cause: getErrorMessage(error) });
  }
};


export const handleBankResolve = async (payload: IBankResolveRequest): Promise<IBankResolveResponse> => {
  if (!appSettings.kora.bankResolve || !appSettings.kora.secretKey) {
    logger.error("Payment gateway is not configured correctly.", {
      provider: "kora",
      hasBankResolveUrl: Boolean(appSettings.kora.bankResolve),
      hasSecretKey: Boolean(appSettings.kora.secretKey),
    });
    throw new Error("Payment gateway is not configured correctly.");
  }

  try {
    const { data } = await axios.post<IBankResolveResponse>(
      appSettings.kora.bankResolve,
      { bank: payload.bank_code, account: payload.account_number },
      { headers: authHeaders(), timeout: 15000 }
    );

    return data;
  } catch (error: unknown) {
    logger.error("Error resolving bank account.", {
      provider: "kora",
      error: getErrorMessage(error),
    });

    throw new Error("Unable to verify bank account at the moment.", { cause: getErrorMessage(error) });
  }
};


export const handleRefund = async (payload: IRefundPayload): Promise<IRefundInitializeResponse> => {
  if (!appSettings.kora.refundUrl || !appSettings.kora.secretKey) {
    logger.error("Payment gateway is not configured correctly.", {
      provider: "kora",
      hasRefundUrl: Boolean(appSettings.kora.refundUrl),
      hasSecretKey: Boolean(appSettings.kora.secretKey),
    });
    throw new Error("Payment gateway is not configured correctly.");
  }

  try {
    const { data } = await axios.post<IRefundInitializeResponse>(
      appSettings.kora.refundUrl,
      payload,
      { headers: authHeaders(), timeout: 15000 }
    );

    return data;
  } catch (error: unknown) {
    logger.error("Error handling refunds.", {
      provider: "kora",
      reference: payload.reference,
      error: getErrorMessage(error),
    });

    throw new Error("Unable to initialize refund at the moment.", { cause: getErrorMessage(error) });
  }
};

export const handlePayout = async (payload: IPayoutPayload): Promise<IPayoutInitializeResponse> => {
  if (!appSettings.kora.payoutUrl || !appSettings.kora.secretKey) {
    logger.error("Payment gateway is not configured correctly.", {
      provider: "kora",
      hasPayoutUrl: Boolean(appSettings.kora.payoutUrl),
      hasSecretKey: Boolean(appSettings.kora.secretKey),
    });
    throw new Error("Payment gateway is not configured correctly.");
  }

  try {
    const { data } = await axios.post<IPayoutInitializeResponse>(
      appSettings.kora.payoutUrl,
      payload,
      { headers: authHeaders(), timeout: 15000 }
    );

    return data;
  } catch (error: unknown) {
    const koraMessage = axios.isAxiosError(error)
      ? (error.response?.data as { message?: string } | undefined)?.message
      : undefined;

    logger.error("Error initializing payout.", {
      provider: "kora",
      reference: payload.reference,
      status: axios.isAxiosError(error) ? error.response?.status : undefined,
      koraResponse: axios.isAxiosError(error) ? error.response?.data : undefined,
      error: getErrorMessage(error),
    });

    throw new Error(koraMessage || "Unable to initialize payout at the moment.", {
      cause: getErrorMessage(error),
    });
  }
};

export const verifyPayout = async (reference: string): Promise<IPayoutVerifyResponse> => {
  if (!appSettings.kora.verifyPayoutUrl || !appSettings.kora.secretKey) {
    logger.error("Payment gateway is not configured correctly.", {
      provider: "kora",
      hasVerifyPayoutUrl: Boolean(appSettings.kora.verifyPayoutUrl),
      hasSecretKey: Boolean(appSettings.kora.secretKey),
    });
    throw new Error("Payment gateway is not configured correctly.");
  }

  try {
    const { data } = await axios.get<IPayoutVerifyResponse>(
      `${appSettings.kora.verifyPayoutUrl}/${encodeURIComponent(reference)}`,
      { headers: authHeaders(), timeout: 15000 }
    );

    return data;
  } catch (error: unknown) {
    logger.error("Error verifying payout.", {
      provider: "kora",
      reference,
      error: getErrorMessage(error),
    });

    throw Object.assign(new Error("Unable to verify payout at the moment."), {
      statusCode: 502,
      cause: getErrorMessage(error),
    });
  }
};
