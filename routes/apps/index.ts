import { Router } from "express";
import v1Routes from "./v1/index";

const router = Router();

// Mount service routes
router.use("/v1", v1Routes);

export default router;
