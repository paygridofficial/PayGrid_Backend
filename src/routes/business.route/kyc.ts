import { Router } from "express";
import * as kyc from "../../controllers/business.controller/kyc";
import authenticate from "../../middlewares/authenticate";

const kycRoutes = (): Router => {
  const router = Router();
  router.post("/kyc/upload", authenticate, kyc.kycHandler);
  return router;
};

export default kycRoutes;
