import { Router, Request, Response } from "express";
import swaggerUi from "swagger-ui-express";
import swaggerDocument from "./swagger";
import registrationRoutes from "./auth.route/auth";
import kycRoutes from "./business.route/kyc";
import transactionRoutes from "./business.route/transaction";
import disputeRoutes from "./client.route/dispute";
import payoutRoutes from "./business.route/payout";
import overviewRoutes from "./business.route/overview";

const routes = (): Router => {
  const router = Router();

  router.get("/", (req: Request, res: Response) => {
    res.status(200).json({
      status: "success",
      message: "PayGrid API is healthy",
    });
  });

  router.use("/api/v1", registrationRoutes());
  router.use("/api/v1", kycRoutes());
  router.use("/api/v1", transactionRoutes());
  router.use("/api/v1", disputeRoutes());
  router.use("/api/v1", payoutRoutes());
  router.use("/api/v1", overviewRoutes());
  router.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

  router.all("/*splat", (req: Request, res: Response) => {
    res.status(404).json({
      message: `This Route ${req.originalUrl} does not exist on this Server`,
    });
  });

  return router;
};

export default routes;
