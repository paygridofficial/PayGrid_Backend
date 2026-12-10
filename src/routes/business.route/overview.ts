import { Router } from "express";
import { overview } from "../../controllers/business.controller/overview";
import authenticate from "../../middlewares/authenticate";
import { loadOverview } from "../../middlewares/overview";

const kycRoutes = (): Router => {
    const router = Router();
    router.get("/overview", authenticate, loadOverview, overview);
    return router;
};

export default kycRoutes;
