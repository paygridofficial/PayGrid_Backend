import { Router } from "express";
import * as transaction from "../../controllers/business.controller/transaction";
import * as delivery from "../../controllers/client.controller/delivery";
import authenticate from "../../middlewares/authenticate";
import { productImageUpload, requireFiles } from "../../middlewares/fileUpload";

const transactionRoutes = (): Router => {
  const router = Router();
  router.post("/transactions/links", authenticate, productImageUpload.array("pictures", 3), requireFiles(), transaction.createTransactionLinkHandler);
  router.get("/transactions/links", transaction.getTransactionLinkHandler);
  router.post("/transactions/links/pay", transaction.payTransactionLinkHandler);
  router.post("/transactions/webhook", transaction.webhookHandler);
  router.get("/transactions/verify", transaction.verifyPaymentHandler);
  router.post("/transactions/track", transaction.trackingHandler);
  router.post("/transactions/verify", transaction.verifyTrackingHandler);
  router.get("/transactions", authenticate, transaction.getAllHandler);
  router.get("/transactions/:id", authenticate, transaction.getOneHandler);
  router.post("/delivery/confirm", delivery.confirmDeliveryHandler);
  router.patch("/transactions/ship/:transactionId", authenticate, transaction.shipOrderHandler);
  return router;
};

export default transactionRoutes;
