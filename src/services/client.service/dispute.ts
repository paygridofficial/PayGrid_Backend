import { QueryFilter } from "mongoose";
import {
  DISPUTABLE_ORDER_STATUSES,
  DisputeOutcome,
  DisputeReason,
  DisputeStatus,
  IDisputeEvidence,
  IDisputeInterface,
  IDisputeRecord,
  isDisputableOrderStatus,
} from "../../interface/client.interface/dispute";
import { ITransactionInterface } from "../../interface/business.interface/transaction";
import { disputeRepository } from "../../repositories/client.repo/dispute";
import { transactionRepository } from "../../repositories/business.repo/transaction";
import { businessRepository } from "../../repositories/auth.repo/auth";
import { brevoEmailService } from "../../utils/brevo";
import { runInTransaction } from "../../utils/dbTransaction";
import { formatPhone } from "../../helper/titleCase";
import logger from "../../utils/logger";
import { DisputeSortField } from "../../schema/client.schema/dispute";
import { handleRefund } from "../../helper/kora";
import { generateReference } from "../../helper/generators";
import { walletRepository } from "../../repositories/business.repo/wallet";
import appSettings from "../../config/environment";

const HOUR_MS = 60 * 60 * 1000;

const hoursFromEnv = (name: string, fallback: number): number => {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

const DISPUTE_WINDOW_HOURS = hoursFromEnv("DISPUTE_WINDOW_HOURS", 7 * 24);

const VENDOR_RESPONSE_HOURS = Math.min(
  Math.max(hoursFromEnv("DISPUTE_RESPONSE_HOURS", appSettings.dispute.min), appSettings.dispute.min),
  appSettings.dispute.max
);

const REASON_LABELS: Record<DisputeReason, string> = {
  not_received: "Item not received",
  wrong_item: "Wrong item",
  damaged: "Damaged item",
  not_as_described: "Not as described",
};

const disputeError = (message: string, statusCode: number, code?: string) =>
  Object.assign(new Error(message), { statusCode, ...(code ? { code } : {}) });

const ALREADY_DISPUTED = "ALREADY_DISPUTED";

const sendSafely = async (label: string, reference: string, send: () => Promise<unknown>): Promise<void> => {
  try {
    await send();
  } catch (error) {
    logger.error(`Failed to send ${label} email.`, {
      reference,
      error: error instanceof Error ? error.message : String(error),
    });
  }
};

const urls = (items: IDisputeEvidence[] | undefined): string[] => (items ?? []).map((item) => item.url);

const toBuyerView = (dispute: IDisputeRecord) => ({
  id: dispute._id.toString(),
  reference: dispute.reference,
  status: dispute.status,
  reason: dispute.reason,
  description: dispute.description,
  evidence: urls(dispute.evidence),
  respondBy: dispute.respondBy,
  createdAt: dispute.createdAt,
  resolution: dispute.resolution ?? null,
});

const toView = (dispute: IDisputeRecord, includeAdminFields = false) => ({
  id: dispute._id.toString(),
  reference: dispute.reference,
  order: dispute.transactionId,
  status: dispute.status,
  reason: dispute.reason,
  description: dispute.description,
  evidence: urls(dispute.evidence),
  vendorResponse: dispute.vendorResponse
    ? {
      message: dispute.vendorResponse.message,
      evidence: urls(dispute.vendorResponse.evidence),
      respondedAt: dispute.vendorResponse.respondedAt,
    }
    : null,
  respondBy: dispute.respondBy,
  resolution: dispute.resolution ?? null,
  createdAt: dispute.createdAt,
  ...(includeAdminFields ? { phone: dispute.phone, events: dispute.events } : {}),
});

export class DisputeService {
  async create(input: {
    reference: string;
    email: string;
    phone: string;
    reason: DisputeReason;
    description: string;
    evidence: IDisputeEvidence[];
  }) {
    const reference = input.reference.trim().toUpperCase();
    const email = input.email.trim().toLowerCase();

    const transaction = await transactionRepository.findReference(reference);

    if (!transaction || transaction.client_email !== email) {
      throw disputeError("Order not found.", 404);
    }

    if (transaction.status !== "successful") {
      throw disputeError("This payment was not completed.", 409);
    }

    const current = transaction.transactionStatus;

    if (current === "disputed") {
      const existing = await disputeRepository.findByReference(reference);
      if (existing) return { dispute: toBuyerView(existing), created: false };
      throw disputeError("A dispute is already open for this order.", 409);
    }

    if (!isDisputableOrderStatus(current)) {
      throw disputeError("This order can no longer be disputed.", 409);
    }

    const now = new Date();
    if (transaction.paidAt) {
      const windowEnds = new Date(transaction.paidAt).getTime() + DISPUTE_WINDOW_HOURS * HOUR_MS;
      if (now.getTime() > windowEnds) throw disputeError("The dispute window for this order has closed.", 409);
    }

    try {
      const dispute = await runInTransaction(async (session) => {
        const updated = await transactionRepository.setTransactionStatusByReference(
          reference,
          [...DISPUTABLE_ORDER_STATUSES],
          "disputed",
          session
        );

        if (!updated) throw disputeError("A dispute is already open for this order.", 409, ALREADY_DISPUTED);

        return disputeRepository.create(
          {
            businessId: updated.businessId,
            transactionId: updated._id,
            reference,
            phone: formatPhone(input.phone),
            reason: input.reason,
            description: input.description,
            evidence: input.evidence,
            previousTransactionStatus: current,
            status: "awaiting_vendor",
            respondBy: new Date(now.getTime() + VENDOR_RESPONSE_HOURS * HOUR_MS),
            events: [{ type: "raised", at: now, by: "buyer" }],
          },
          session
        );
      });

      logger.info("Dispute raised.", { reference, disputeId: dispute._id.toString() });

      try {
        await this.notifyRaised(transaction, dispute);
      } catch (error) {
        logger.error("Failed to send dispute notifications.", {
          reference,
          error: error instanceof Error ? error.message : String(error),
        });
      }

      return { dispute: toBuyerView(dispute), created: true };
    } catch (error) {
      const code = (error as { code?: unknown }).code;
      if (code === ALREADY_DISPUTED || code === 11000) {
        const existing = await disputeRepository.findByReference(reference);
        if (existing) return { dispute: toBuyerView(existing), created: false };
      }
      throw error;
    }
  }

  async reply(id: string, businessId: string, input: { message: string; evidence: IDisputeEvidence[] }) {
    const updated = await disputeRepository.addVendorReply(id, businessId, input, new Date());

    if (!updated) {
      const existing = await disputeRepository.findOneForBusiness(id, businessId);
      if (!existing) throw disputeError("Dispute not found.", 404);
      if (existing.status !== "awaiting_vendor") {
        throw disputeError("You have already replied, or this dispute is closed.", 409);
      }
      throw disputeError("The response window for this dispute has closed.", 409);
    }

    logger.info("Vendor replied to dispute.", { disputeId: id, businessId });
    return toView(updated);
  }

  async resolve(id: string, input: { outcome: DisputeOutcome; refundAmount?: number; reason: string }) {
    const dispute = await disputeRepository.findById(id);
    if (!dispute) throw disputeError("Dispute not found.", 404);
    if (dispute.status === "resolved") throw disputeError("This dispute has already been resolved.", 409);

    if (dispute.status === "awaiting_vendor" && new Date(dispute.respondBy).getTime() > Date.now()) {
      throw disputeError(`The vendor can still respond until ${new Date(dispute.respondBy).toISOString()}.`, 409);
    }

    const transaction = await transactionRepository.findById(dispute.transactionId.toString());
    if (!transaction) throw disputeError("Order not found.", 404);

    let refundAmount: number;
    let nextOrderStatus: "released" | "refunded";

    if (input.outcome === "release") {
      refundAmount = 0;
      nextOrderStatus = "released";
    } else if (input.outcome === "refund") {
      refundAmount = transaction.amount;
      nextOrderStatus = "refunded";
    } else {
      const split = input.refundAmount;
      if (split === undefined || split <= 0 || split >= transaction.amount) {
        throw disputeError("For a split, the refund amount must be more than 0 and less than the order amount.", 400);
      }
      refundAmount = Number(split.toFixed(2));
      nextOrderStatus = "released";
    }

    if (input.outcome !== "release") {
      try {
        const response = await handleRefund({
          amount: refundAmount,
          payment_reference: transaction.reference,
          reference: await generateReference(),
          reason: input.reason,
          // webhook_url
        });

        if (response.status === false) {
          throw new Error(response.message || "Refund was rejected by the gateway.");
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        logger.error("Refund request to gateway failed.", {
          disputeId: id,
          reference: transaction.reference,
          error: message,
        });
        throw disputeError("Unable to process the refund at the moment. The dispute has not been resolved.", 502);
      }
    }

    const resolvedAt = new Date();

    const resolved = await runInTransaction(async (session) => {
      const closed = await disputeRepository.resolveIfOpen(
        id,
        { outcome: input.outcome, refundAmount, reason: input.reason, resolvedAt, moneyMovement: "simulated" },
        session
      );
      if (!closed) throw disputeError("This dispute has already been resolved.", 409);

      const updated = await transactionRepository.setTransactionStatusByReference(
        transaction.reference,
        ["disputed"],
        nextOrderStatus,
        session,
        refundAmount
      );
      if (!updated) throw disputeError("The order is no longer in dispute.", 409);

      if (input.outcome === "split") {
        const vendorShare = Number((transaction.amount - refundAmount).toFixed(2));
        const moved = await walletRepository.settleEscrow(
          dispute.businessId.toString(),
          transaction.amount,
          vendorShare,
          session
        );
        if (!moved) throw disputeError("The vendor wallet could not be updated.", 409);
      }

      return closed;
    });

    logger.info("Dispute resolved.", { disputeId: id, reference: transaction.reference, outcome: input.outcome });

    await this.notifyResolved(transaction, dispute.businessId.toString(), input.outcome, refundAmount, input.reason);
    return toView(resolved, true);
  }

  async getAll(
    businessId: string | null,
    options: {
      status?: DisputeStatus;
      sortBy: DisputeSortField;
      order: "asc" | "desc";
      offset: number;
      limit: number;
    }
  ) {
    const filter: QueryFilter<IDisputeInterface> = {};
    if (businessId) filter.businessId = businessId;
    if (options.status) filter.status = options.status;

    const direction = options.order === "asc" ? 1 : -1;
    const sort: Record<string, 1 | -1> = { [options.sortBy]: direction, _id: direction };

    const isAdmin = businessId === null;
    const { items, total } = await disputeRepository.findAll(
      filter,
      sort,
      { offset: options.offset, limit: options.limit },
      isAdmin
    );

    return { items: items.map((item) => toView(item, isAdmin)), total };
  }

  async getOne(id: string, businessId: string) {
    const dispute = await disputeRepository.findOneForBusiness(id, businessId);
    if (!dispute) throw disputeError("Dispute not found.", 404);
    return toView(dispute);
  }

  async getOneForAdmin(id: string) {
    const dispute = await disputeRepository.findOneForAdmin(id);
    if (!dispute) throw disputeError("Dispute not found.", 404);
    return toView(dispute, true);
  }

  private async notifyRaised(transaction: ITransactionInterface, dispute: IDisputeRecord): Promise<void> {
    const shared = {
      customerName: transaction.client_name,
      amount: transaction.amount,
      currency: transaction.currency,
      reference: transaction.reference,
      reason: REASON_LABELS[dispute.reason],
      description: dispute.description,
      respondBy: dispute.respondBy,
    };

    await sendSafely("dispute raised (customer)", transaction.reference, () =>
      brevoEmailService.sendDisputeOpenedEmail({
        ...shared,
        audience: "customer",
        email: transaction.client_email,
        name: transaction.client_name,
      })
    );

    const business = await businessRepository.findById(transaction.businessId.toString());
    if (!business) return;

    await sendSafely("dispute raised (vendor)", transaction.reference, () =>
      brevoEmailService.sendDisputeOpenedEmail({
        ...shared,
        audience: "business",
        email: business.email,
        name: business.name,
      })
    );
  }

  private async notifyResolved(
    transaction: ITransactionInterface,
    businessId: string,
    outcome: DisputeOutcome,
    refundAmount: number,
    reason: string
  ): Promise<void> {
    const shared = {
      outcome,
      customerName: transaction.client_name,
      amount: transaction.amount,
      currency: transaction.currency,
      refundAmount,
      reference: transaction.reference,
      reason,
    };

    await sendSafely("dispute resolved (customer)", transaction.reference, () =>
      brevoEmailService.sendDisputeDecisionEmail({
        ...shared,
        audience: "customer",
        email: transaction.client_email,
        name: transaction.client_name,
      })
    );

    const business = await businessRepository.findById(businessId);
    if (!business) return;

    await sendSafely("dispute resolved (vendor)", transaction.reference, () =>
      brevoEmailService.sendDisputeDecisionEmail({
        ...shared,
        audience: "business",
        email: business.email,
        name: business.name,
      })
    );
  }
}

export const disputeService = new DisputeService();
