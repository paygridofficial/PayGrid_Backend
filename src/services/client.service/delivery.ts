import { timingSafeEqual } from "node:crypto";
import { IConfirmOrder } from "../../interface/client.interface/delivery";
import { transactionRepository } from "../../repositories/business.repo/transaction";
import { walletRepository } from "../../repositories/business.repo/wallet";
import { runInTransaction } from "../../utils/dbTransaction";
import { deleteCachedData, getCachedData, setCachedData } from "../../config/redis";
import logger from "../../utils/logger";

const MAX_ATTEMPTS = 5;
const ATTEMPT_WINDOW_SECONDS = 3600;
const RELEASABLE_STATUSES = ["paid", "shipped", "delivered"] as const;

const deliveryError = (message: string, statusCode: number) =>
  Object.assign(new Error(message), { statusCode });

const sameCode = (a: string, b: string): boolean => {
  const first = Buffer.from(a);
  const second = Buffer.from(b);
  return first.length === second.length && timingSafeEqual(first, second);
};

export class DeliveryService {
  async confirm(input: IConfirmOrder) {
    const reference = input.reference.trim().toUpperCase();
    const attemptsKey = `delivery:attempts:${reference}`;

    const attempts = Number((await getCachedData(attemptsKey)) ?? 0);
    if (attempts >= MAX_ATTEMPTS) {
      throw deliveryError("Too many wrong attempts. Please try again later.", 429);
    }

    const transaction = await transactionRepository.findReference(reference);

    if (
      !transaction ||
      transaction.status !== "successful" ||
      !transaction.delivery_code ||
      !sameCode(transaction.delivery_code, input.delivery_code)
    ) {
      await setCachedData(attemptsKey, String(attempts + 1), ATTEMPT_WINDOW_SECONDS);
      throw deliveryError("Invalid reference or delivery code.", 400);
    }

    if (transaction.transactionStatus === "released") {
      throw deliveryError("This delivery has already been confirmed.", 409);
    }
    if (transaction.transactionStatus === "disputed") {
      throw deliveryError("This order is under dispute and cannot be confirmed.", 409);
    }
    if (!RELEASABLE_STATUSES.some((status) => status === transaction.transactionStatus)) {
      throw deliveryError("This order cannot be confirmed.", 409);
    }

    const released = await runInTransaction(async (session) => {
      const updated = await transactionRepository.setTransactionStatusByReference(
        reference,
        [...RELEASABLE_STATUSES],
        "released",
        session
      );
      if (!updated) throw deliveryError("This order can no longer be confirmed.", 409);

      const moved = await walletRepository.settleEscrow(
        updated.businessId.toString(),
        updated.amount,
        updated.amount,
        session
      );
      if (!moved) throw deliveryError("The vendor wallet could not be updated.", 409);

      return updated;
    });

    await deleteCachedData(attemptsKey);

    logger.info("Delivery confirmed and funds released.", {
      reference,
      businessId: released.businessId.toString(),
      amount: released.amount,
    });

    return {
      reference,
      transactionStatus: "released" as const,
      amount: released.amount,
    };
  }
}

export const deliveryService = new DeliveryService();
