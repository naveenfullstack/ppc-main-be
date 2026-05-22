import { Router } from "express";
import cmsRoutes from "./cms/index";

const router = Router();

// Mount service routes
router.use("/cms", cmsRoutes);

export default router;
