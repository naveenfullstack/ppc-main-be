import { Router } from "express";
import { jwtMiddleware } from "../../../shared/middleware/jwtMiddleware";
import { getStart } from "./getStart";
import { createCategory } from "./categories/createCategory";
import { updateCategoryName } from "./categories/updateCategory";
import { getCategories } from "./categories/getCategories";

const router = Router();

// Create or update starting balance/currency for a workspace
router.post("/start", jwtMiddleware, getStart);
router.post("/categories", jwtMiddleware, createCategory);
router.put("/categories/:categoryId", jwtMiddleware, updateCategoryName);
router.get("/categories", jwtMiddleware, getCategories);

export default router;
