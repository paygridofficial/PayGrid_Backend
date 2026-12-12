import { timingSafeEqual } from "node:crypto";
import { QueryFilter } from "mongoose";
import {
  DISPUTABLE_ORDER_STATUSES,
  DisputeOutcome,
  DisputeEventType,
  DisputeReason,
  DisputeStatus,
  IDisputeEvidence,
  IDisputeInterface,
  IDisputeRecord,
  IDisputeReturn,
  MAX_RETURN_CODE_ATTEMPTS,
  ReturnCondition,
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
import { generateOtp, generateReference } from "../../helper/generators";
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

const RETURN_BUYER_HOURS = hoursFromEnv("RETURN_BUYER_HOURS", 5 * 24);
const RETURN_VENDOR_HOURS = hoursFromEnv("RETURN_VENDOR_HOURS", 3 * 24);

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

const RETURN_EVENT_NAMES: Partial<Record<DisputeEventType, string>> = {
  return_requested: "return_approved",
  return_shipped: "buyer_shipped",
  return_received: "vendor_received",
  return_rejected: "vendor_reported_problem",
  return_not_received: "vendor_not_received",
  resolved: "admin_resolved",
};

const toReturnView = (dispute: IDisputeRecord, returnCode?: string | null) => {
  const info: IDisputeReturn | undefined = dispute.returnDetails;
  if (!info) return null;

  const resolvedStatus = dispute.resolution
    ? dispute.resolution.outcome === "release"
      ? "released"
      : "refunded"
    : null;

  const reported = info.vendorCondition === "problem" || info.vendorCondition === "not_received";

  return {
    status: resolvedStatus ?? dispute.status,
    requestReason: info.requestReason,
    approvedAt: info.requestedAt,
    returnAddress: info.returnAddress,
    buyerDeadline: info.buyerDeadline,
    vendorDeadline: info.vendorDeadline ?? null,
    shipment: info.shippedAt
      ? {
        courierName: info.courierName ?? "",
        courierPhone: info.courierPhone ?? "",
        waybill: info.waybill ?? "",
        receiptPhoto: urls(info.receiptPhoto),
        packingProof: urls(info.packingProof),
        shippedAt: info.shippedAt,
      }
      : null,
    vendorCondition: info.vendorCondition ?? null,
    receivedAt: info.receivedAt ?? null,
    vendorReport: reported
      ? {
        kind: info.vendorCondition,
        message: info.vendorMessage ?? "",
        photos: urls(info.vendorEvidence),
        at: info.vendorReportedAt ?? null,
      }
      : null,
    ...(returnCode !== undefined ? { returnCode } : {}),
    events: (dispute.events ?? []).flatMap((event) => {
      const type = RETURN_EVENT_NAMES[event.type];
      return type ? [{ type, at: event.at }] : [];
    }),
  };
};

const toBuyerView = (dispute: IDisputeRecord, returnCode?: string | null) => ({
  id: dispute._id.toString(),
  reference: dispute.reference,
  status: dispute.status,
  reason: dispute.reason,
  description: dispute.description,
  evidence: urls(dispute.evidence),
  respondBy: dispute.respondBy,
  createdAt: dispute.createdAt,
  resolution: dispute.resolution ?? null,
  return: toReturnView(dispute, returnCode),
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
  return: toReturnView(dispute),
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

  private async ensureReturnCode(transaction: ITransactionInterface): Promise<string> {
    if (transaction.return_code) return transaction.return_code;

    const code = await generateOtp();
    await transactionRepository.setReturnCodeIfMissing(transaction.reference, code);

    const fresh = await transactionRepository.findReference(transaction.reference);
    return fresh?.return_code ?? code;
  }

  async lookup(input: { reference: string; email: string }) {
    const reference = input.reference.trim().toUpperCase();
    const email = input.email.trim().toLowerCase();

    const transaction = await transactionRepository.findReference(reference);
    if (!transaction || transaction.client_email !== email) throw disputeError("Order not found.", 404);

    const dispute = await disputeRepository.findByReference(reference);
    if (!dispute) throw disputeError("There is no dispute for this order.", 404);

    const returnCode = dispute.returnDetails?.status === "in_transit" ? transaction.return_code ?? null : null;
    const business = await businessRepository.findById(transaction.businessId.toString());

    return {
      ...toBuyerView(dispute, returnCode),
      order: {
        itemName: transaction.item?.name ?? null,
        amount: transaction.amount,
        currency: transaction.currency,
        trackingId: transaction.trackingId ?? null,
        buyerName: transaction.client_name,
        vendorName: business?.name ?? null,
      },
    };
  }

  async requireReturn(id: string, input: { reason: string; returnAddress?: string }) {
    const dispute = await disputeRepository.findById(id);
    if (!dispute) throw disputeError("Dispute not found.", 404);

    if (dispute.status !== "awaiting_vendor" && dispute.status !== "under_review") {
      throw disputeError("A return can only be requested while the dispute is open and no return has started.", 409);
    }

    if (dispute.status === "awaiting_vendor" && new Date(dispute.respondBy).getTime() > Date.now()) {
      throw disputeError(`The vendor can still respond until ${new Date(dispute.respondBy).toISOString()}.`, 409);
    }

    const transaction = await transactionRepository.findById(dispute.transactionId.toString());
    if (!transaction) throw disputeError("Order not found.", 404);

    const business = await businessRepository.findById(dispute.businessId.toString());
    const returnAddress = input.returnAddress?.trim() || business?.address?.trim() || "";
    if (!returnAddress) {
      throw disputeError("Add a return address. The vendor has no address on their account.", 400);
    }

    await this.ensureReturnCode(transaction);

    const now = new Date();
    const updated = await disputeRepository.requireReturn(
      id,
      {
        reason: input.reason,
        returnAddress,
        buyerDeadline: new Date(now.getTime() + RETURN_BUYER_HOURS * HOUR_MS),
      },
      now
    );
    if (!updated) throw disputeError("A return can no longer be requested for this dispute.", 409);

    logger.info("Return requested for dispute.", { disputeId: id, reference: dispute.reference });
    return toView(updated, true);
  }

  async shipReturn(input: {
    reference: string;
    email: string;
    courierName: string;
    courierPhone: string;
    waybill: string;
    receiptPhoto: IDisputeEvidence[];
    packingProof: IDisputeEvidence[];
  }) {
    const reference = input.reference.trim().toUpperCase();
    const email = input.email.trim().toLowerCase();

    const transaction = await transactionRepository.findReference(reference);
    if (!transaction || transaction.client_email !== email) throw disputeError("Order not found.", 404);

    const dispute = await disputeRepository.findByReference(reference);
    if (!dispute) throw disputeError("There is no dispute for this order.", 404);

    if (dispute.status === "return_in_transit") {
      throw disputeError("You have already sent in the return details for this order.", 409);
    }
    if (dispute.status !== "return_requested") {
      throw disputeError("No return has been requested for this order.", 409);
    }

    if (input.receiptPhoto.length === 0) {
      throw disputeError("Add a photo of the courier receipt or waybill.", 400);
    }
    if (input.packingProof.length === 0) {
      throw disputeError("Add a photo or video of the item being packed.", 400);
    }

    const returnCode = await this.ensureReturnCode(transaction);
    const now = new Date();

    const updated = await disputeRepository.submitReturn(
      dispute._id.toString(),
      {
        courierName: input.courierName,
        courierPhone: formatPhone(input.courierPhone),
        waybill: input.waybill,
        receiptPhoto: input.receiptPhoto,
        packingProof: input.packingProof,
        vendorDeadline: new Date(now.getTime() + RETURN_VENDOR_HOURS * HOUR_MS),
      },
      now
    );
    if (!updated) throw disputeError("No return has been requested for this order.", 409);

    logger.info("Return shipped by buyer.", { disputeId: dispute._id.toString(), reference });
    return toBuyerView(updated, returnCode);
  }

  async receiveReturn(
    id: string,
    businessId: string,
    input: { code: string; condition: ReturnCondition; message?: string; evidence: IDisputeEvidence[] }
  ) {
    const existing = await disputeRepository.findOneForBusiness(id, businessId);
    if (!existing) throw disputeError("Dispute not found.", 404);

    if (existing.status !== "return_in_transit") {
      throw disputeError("There is no returned item waiting to be confirmed for this dispute.", 409);
    }

    if (input.condition === "problem" && input.evidence.length === 0) {
      throw disputeError("Add at least one photo or video showing the problem with the item.", 400);
    }

    const attempted = await disputeRepository.bumpReturnAttempt(id, businessId, MAX_RETURN_CODE_ATTEMPTS);
    if (!attempted) {
      throw disputeError("Too many wrong codes. Please contact PayGrid support.", 429);
    }

    const transaction = await transactionRepository.findReference(existing.reference);
    const stored = transaction?.return_code ?? "";
    const matches = stored.length > 0 && stored.length === input.code.length &&
      timingSafeEqual(Buffer.from(stored), Buffer.from(input.code));

    if (!matches) throw disputeError("The return code is incorrect.", 400);

    const completed = await disputeRepository.completeReturn(
      id,
      businessId,
      { condition: input.condition, message: input.message, evidence: input.evidence },
      new Date()
    );
    if (!completed) throw disputeError("There is no returned item waiting to be confirmed for this dispute.", 409);

    logger.info("Return confirmed by vendor.", { disputeId: id, businessId, condition: input.condition });
    return toView(completed);
  }

  async reportNotReceived(
    id: string,
    businessId: string,
    input: { message: string; evidence: IDisputeEvidence[] }
  ) {
    const existing = await disputeRepository.findOneForBusiness(id, businessId);
    if (!existing) throw disputeError("Dispute not found.", 404);

    if (existing.status !== "return_in_transit") {
      throw disputeError("There is no returned item on its way for this dispute.", 409);
    }

    const updated = await disputeRepository.markNotReceived(id, businessId, input, new Date());
    if (!updated) throw disputeError("There is no returned item on its way for this dispute.", 409);

    logger.info("Vendor reported the return as not received.", { disputeId: id, businessId });
    return toView(updated);
  }

  async resolve(id: string, input: { outcome: DisputeOutcome; refundAmount?: number; reason: string }) {
    const dispute = await disputeRepository.findById(id);
    if (!dispute) throw disputeError("Dispute not found.", 404);
    if (dispute.status === "resolved") throw disputeError("This dispute has already been resolved.", 409);

    if (dispute.status === "awaiting_vendor" && new Date(dispute.respondBy).getTime() > Date.now()) {
      throw disputeError(`The vendor can still respond until ${new Date(dispute.respondBy).toISOString()}.`, 409);
    }

    const returnStatus = dispute.returnDetails?.status;
    if (input.outcome !== "release" && (returnStatus === "requested" || returnStatus === "in_transit")) {
      throw disputeError(
        "The item has not been returned yet. A refund can only be made after the vendor confirms the return.",
        409
      );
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

      const vendorShare = Number((transaction.amount - refundAmount).toFixed(2));
      const moved = await walletRepository.settleEscrow(
        dispute.businessId.toString(),
        transaction.amount,
        vendorShare,
        session
      );
      if (!moved) throw disputeError("The vendor wallet could not be updated.", 409);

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