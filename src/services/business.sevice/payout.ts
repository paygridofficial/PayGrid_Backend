import { QueryFilter, Types } from "mongoose";
import { randomBytes } from "node:crypto";
import {
  IPayoutInitializeRequest,
  IPayoutInterface,
  IPayoutWebhookPayload,
  PAYOUT_STATUSES,
  PayoutStatus,
} from "../../interface/business.interface/payout";
import { payoutRepository } from "../../repositories/business.repo/payout";
import { walletRepository } from "../../repositories/business.repo/wallet";
import { kycRepository } from "../../repositories/business.repo/kyc";
import { businessRepository } from "../../repositories/auth.repo/auth";
import { handlePayout, verifyPayout as verifyKoraPayout } from "../../helper/kora";
import { runInTransaction } from "../../utils/dbTransaction";
import appSettings from "../../config/environment";
import logger from "../../utils/logger";

const statusError = (message: string, statusCode: number) =>
  Object.assign(new Error(message), { statusCode });

const roundMoney = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

const generatePayoutReference = (): string => `PGO-${randomBytes(6).toString("hex").toUpperCase()}`;

export class PayoutService {
  private async markSuccessful(reference: string): Promise<void> {
    const updated = await payoutRepository.updateStatusByReference(reference, ["pending"], {
      $set: { status: "successful", gatewayStatus: "success", paidAt: new Date() },
      $unset: { failureReason: "" },
    });

    if (updated) logger.info("Payout completed.", { reference });
  }

  private async failAndReverse(reference: string, reason: string): Promise<void> {
    const reversed = await runInTransaction(async (session) => {
      const updated = await payoutRepository.updateStatusByReference(
        reference,
        ["pending"],
        { $set: { status: "failed", gatewayStatus: "failed", failureReason: reason } },
        session
      );

      if (!updated) return false;

      await walletRepository.creditBalance(updated.businessId.toString(), updated.amount, session);
      return true;
    });

    if (reversed) logger.warn("Payout failed and funds returned to wallet.", { reference, reason });
  }

  async initializePayout(request: IPayoutInitializeRequest): Promise<IPayoutInterface> {
    const baseApiUrl = appSettings.api.baseUrl.replace(/\/+$/, "");
    const amount = roundMoney(Number(request.amount));
    if (!Number.isFinite(amount) || amount <= 0) throw new Error("Amount must be greater than zero.");
    if (!Types.ObjectId.isValid(request.businessId)) throw new Error("Invalid business.");

    const wallet = await walletRepository.findByBusinessId(request.businessId);
    if (!wallet) throw statusError("Wallet not found.", 404);
    if (!wallet.kycStatus) throw statusError("Complete your KYC before requesting a payout.", 403);
    if (wallet.walletStatus !== "active") throw statusError("Your wallet is not active.", 403);

    const kyc = await kycRepository.findByBusinessId(request.businessId);
    if (!kyc) throw statusError("KYC details not found.", 403);

    const business = await businessRepository.findById(request.businessId);
    if (!business) throw statusError("Business not found.", 404);

    const fee = roundMoney(amount * appSettings.kora.payout_charge);
    const netAmount = roundMoney(amount - fee);
    if (netAmount <= 0) throw new Error("Amount is too small after charges.");

    const reference = generatePayoutReference();
    const narration = `PayGrid payout ${reference}`;

    const payout = await runInTransaction(async (session) => {
      const debited = await walletRepository.debitBalance(request.businessId, amount, session);
      if (!debited) throw statusError("Insufficient wallet balance.", 400);

      return payoutRepository.create(
        {
          businessId: new Types.ObjectId(request.businessId),
          reference,
          amount,
          fee,
          netAmount,
          currency: "NGN",
          status: "pending",
          gatewayStatus: "pending",
          narration,
          bank: {
            bank_name: kyc.bank.bank_name,
            bank_code: kyc.bank.bank_code,
            account_name: kyc.bank.account_name,
            account_number: kyc.bank.account_number,
          },
        },
        session
      );
    });

    try {
      const response = await handlePayout({
        reference,
        // notification_url: `${baseApiUrl}/api/v1/payout/webhook`,
        destination: {
          type: "bank_account",
          amount: netAmount,
          currency: "NGN",
          narration,
          bank_account: {
            account: kyc.bank.bank_name ? '0000000000' : '',
            bank: kyc.bank.bank_code ? '033' : '',
          },
          customer: {
            name: `${kyc.firstname} ${kyc.lastname}`.trim(),
            email: business.email,
          },
        },
      });

      if (response.status === false) {
        throw new Error(response.message || "Payout was rejected by the gateway.");
      }

      const gatewayStatus = String(response.data?.status ?? "processing").toLowerCase();
      if (gatewayStatus === "success") {
        await this.markSuccessful(reference);
      } else if (gatewayStatus === "failed") {
        await this.failAndReverse(reference, "Payout failed at the gateway.");
        throw statusError("Payout failed. Your balance has not been changed.", 502);
      }
    } catch (error) {
      if ((error as { statusCode?: number }).statusCode === 502) throw error;

      const message = error instanceof Error ? error.message : String(error);
      await this.failAndReverse(reference, message);
      logger.error("Payout request to gateway failed.", { reference, error: message });
      throw statusError("Unable to process payout at the moment. Your balance has not been changed.", 502);
    }

    logger.info("Payout initialized.", { reference, businessId: request.businessId });

    const refreshed = await payoutRepository.findByReference(reference);
    if (!refreshed) throw new Error("Payout record not found.");
    return refreshed;
  }

  async verifyPayout(reference: string, businessId: string): Promise<IPayoutInterface> {
    const payout = await payoutRepository.findByReference(reference);
    if (!payout || payout.businessId.toString() !== businessId) {
      throw statusError("Payout not found.", 404);
    }

    if (payout.status === "pending") {
      const response = await verifyKoraPayout(reference);
      if (response.status === false) {
        throw statusError(response.message || "Unable to verify payout at the moment.", 502);
      }

      const gatewayStatus = String(response.data?.status ?? "processing").toLowerCase();
      if (gatewayStatus === "success") {
        await this.markSuccessful(reference);
      } else if (gatewayStatus === "failed") {
        await this.failAndReverse(reference, response.data?.message ?? "Payout failed at the gateway.");
      }
    }

    const refreshed = await payoutRepository.findByReference(reference);
    if (!refreshed) throw statusError("Payout not found.", 404);
    return refreshed;
  }

  async processWebhook(payload: IPayoutWebhookPayload): Promise<void> {
    const { reference } = payload.data;

    const payout = await payoutRepository.findByReference(reference);
    if (!payout) throw new Error("Payout record not found.");

    if (payload.event === "transfer.success") {
      await this.markSuccessful(reference);
      return;
    }

    await this.failAndReverse(reference, payload.data.message ?? "Payout failed at the gateway.");
  }

  async getAll(
    businessId: string,
    options: { status?: unknown; offset: number; limit: number }
  ): Promise<{ items: IPayoutInterface[]; total: number }> {
    const filter: QueryFilter<IPayoutInterface> = { businessId };

    if (typeof options.status === "string" && PAYOUT_STATUSES.includes(options.status as PayoutStatus)) {
      filter.status = options.status as PayoutStatus;
    }

    return payoutRepository.findAll(filter, { offset: options.offset, limit: options.limit });
  }

  async getOne(id: string, businessId: string): Promise<IPayoutInterface> {
    const payout = await payoutRepository.findOneForBusiness(id, businessId);
    if (!payout) throw statusError("Payout not found.", 404);
    return payout;
  }
}

export const payoutService = new PayoutService();
