import { Router } from "express";
import authenticate from "../../middlewares/authenticate";
import * as payout from "../../controllers/business.controller/payout";

const payoutRoutes = (): Router => {
  const router = Router();

  router.post("/payouts", authenticate, payout.payoutHandler);
  router.get("/payouts", authenticate, payout.getAllPayoutsHandler);
  router.get("/payouts/verify", authenticate, payout.verifyPayoutHandler);
  router.get("/payouts/:id", authenticate, payout.getOnePayoutHandler);
  router.post("/payout/webhook", payout.payoutWebhookHandler);

  return router;
};

export default payoutRoutes;
