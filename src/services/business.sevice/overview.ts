import { walletRepository } from "../../repositories/business.repo/wallet";
import walletModel from "../../models/business.model/wallet";
import { transactionService } from "./transaction";
import { disputeService } from "../client.service/dispute";
import { getCachedData, setCachedData } from "../../config/redis";
import logger from "../../utils/logger";

const OVERVIEW_LIMIT = 20;
const REFRESH_INTERVAL_MS = 15_000;
const CACHE_TTL_SECONDS = 60;

const cacheKey = (businessId: string) => `overview:${businessId}`;

export const getOverview = async (businessId: string) => {
  const [wallet, transaction, dispute] = await Promise.all([
    walletRepository.findByBusinessId(businessId),
    transactionService.getAll(businessId, { offset: 0, limit: OVERVIEW_LIMIT }),
    disputeService.getAll(businessId, {
      sortBy: "createdAt",
      order: "desc",
      offset: 0,
      limit: OVERVIEW_LIMIT,
    }),
  ]);

  return {
    wallet,
    dispute: { items: dispute.items, total: dispute.total },
    transaction: { items: transaction.items, total: transaction.total },
  };
};

export const refreshOverview = async (businessId: string) => {
  const data = await getOverview(businessId);
  await setCachedData(cacheKey(businessId), JSON.stringify(data), CACHE_TTL_SECONDS);
  return data;
};

export const getCachedOverview = async (businessId: string) => {
  const cached = await getCachedData(cacheKey(businessId));
  if (cached) return JSON.parse(cached) as Awaited<ReturnType<typeof getOverview>>;
  return refreshOverview(businessId);
};

let running = false;

const refreshAllOverviews = async () => {
  if (running) return;
  running = true;

  try {
    const businessIds = await walletModel.distinct("businessId");
    await Promise.allSettled(businessIds.map((id) => refreshOverview(String(id))));
  } catch (error) {
    logger.error("Failed to refresh overviews.", error);
  } finally {
    running = false;
  }
};

export const startOverviewRefresh = () => {
  void refreshAllOverviews();
  const timer = setInterval(refreshAllOverviews, REFRESH_INTERVAL_MS);
  timer.unref();
  logger.info("Overview auto refresh started.");
};