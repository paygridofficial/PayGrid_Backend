import { Router } from "express";
import * as registration from "../../controllers/business.controller/registration";

const registrationRoutes = (): Router => {
  const router = Router();
  router.post("/auth/register", registration.registerHandler);
  router.post("/auth/verify", registration.verifyHandler);
  router.post("/auth/forget", registration.forgetPasswordHandler);
  router.post("/auth/reset", registration.resetPasswordHandler);
  router.post("/auth/login", registration.loginHandler);
  return router;
};

export default registrationRoutes;
