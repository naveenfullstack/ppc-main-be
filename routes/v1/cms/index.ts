import { Router } from "express";
import { jwtMiddleware } from "../../../shared/middleware";
import { createCollection } from "./createCollection";
import { getCollections } from "./getCollections";
import { getCollectionById } from "./getCollectionById";
import { updateCollection } from "./updateCollection";
import { deleteCollection } from "./deleteCollection";

const router = Router();

router.use(jwtMiddleware);

router.post("/collections", createCollection);
router.get("/collections", getCollections);
router.get("/collections/:collectionId", getCollectionById);
router.put("/collections/:collectionId", updateCollection);
router.delete("/collections/:collectionId", deleteCollection);

export default router;
