import { Router } from "express";
import * as auth from "../../controllers/auth.controller/auth";
import authenticate from "../../middlewares/authenticate";
import { profileImageUpload, requireFiles } from "../../middlewares/fileUpload";

const authRoutes = (): Router => {
  const router = Router();
  router.post("/auth/register", auth.registerHandler);
  router.post("/admin/pg/team/auth", auth.adminRegisterHandler);
  router.post("/auth/verify", auth.verifyHandler);
  router.post("/auth/forget", auth.forgetPasswordHandler);
  router.post("/auth/reset", auth.resetPasswordHandler);
  router.post("/auth/resend-otp", auth.resendOtpHandler);
  router.post("/auth/login", auth.loginHandler);
  router.get("/auth/refresh", auth.refreshTokenHandler);
  router.get("/auth/:id", auth.getOneHandler);
  router.get("/auth", auth.getAllHandler);
  router.patch("/auth/password", authenticate, auth.updatePasswordHandler);
  router.patch("/auth/profile", profileImageUpload.single("image"), requireFiles(), authenticate, auth.updateProfilePictureHandler);
  return router;
};

export default authRoutes;
