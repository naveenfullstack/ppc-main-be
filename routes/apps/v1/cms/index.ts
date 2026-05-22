import { Router } from "express";
import cmsRoutes from "./records/index";
import { apiKeyMiddleware } from "../../../../shared/middleware";

const router = Router();

router.use(apiKeyMiddleware);

// Mount service routes
router.use("/", cmsRoutes);

export default router;
