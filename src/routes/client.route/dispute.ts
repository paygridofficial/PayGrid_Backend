import { Router } from "express";
import * as dispute from "../../controllers/client.controller/dispute";
import authenticate, { authorize } from "../../middlewares/authenticate";
import {
  disputeEvidenceUpload,
  MAX_EVIDENCE_FILES,
  verifyEvidenceImages,
  returnEvidenceUpload,
  MAX_RETURN_FILES,
  returnShipFields,
  verifyReturnEvidence,
} from "../../middlewares/fileUpload";

const disputeRoutes = (): Router => {
  const router = Router();
  router.post(
    "/disputes",
    disputeEvidenceUpload.array("photos", MAX_EVIDENCE_FILES),
    verifyEvidenceImages,
    dispute.createDisputeHandler
  );
  router.post("/disputes/lookup", dispute.lookupDisputeHandler);
  router.post(
    "/disputes/return",
    returnEvidenceUpload.fields(returnShipFields),
    verifyReturnEvidence,
    dispute.shipReturnHandler
  );
  router.get("/disputes", authenticate, dispute.getAllDisputesHandler);
  router.get("/disputes/:id", authenticate, dispute.getOneDisputeHandler);
  router.post(
    "/disputes/:id/reply",
    authenticate,
    disputeEvidenceUpload.array("photos", MAX_EVIDENCE_FILES),
    verifyEvidenceImages,
    dispute.replyDisputeHandler
  );
  router.post(
    "/disputes/:id/return/receive",
    authenticate,
    returnEvidenceUpload.array("photos", MAX_RETURN_FILES),
    verifyReturnEvidence,
    dispute.receiveReturnHandler
  );
  router.post(
    "/disputes/:id/return/not-received",
    authenticate,
    returnEvidenceUpload.array("photos", MAX_RETURN_FILES),
    verifyReturnEvidence,
    dispute.notReceivedHandler
  );
  router.get("/admin/disputes", authenticate, authorize("admin"), dispute.getAllDisputesAdminHandler);
  router.get("/admin/disputes/:id", authenticate, authorize("admin"), dispute.getOneDisputeAdminHandler);
  router.patch("/admin/disputes/:id/require-return", authenticate, authorize("admin"), dispute.requireReturnHandler);
  router.patch("/admin/disputes/:id/resolve", authenticate, authorize("admin"), dispute.resolveDisputeHandler);
  return router;
};

export default disputeRoutes;