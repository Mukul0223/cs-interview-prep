import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth.js";
import { requireRole } from "../../middleware/requireRole.js";
import adminCategoriesRouter from "./categories.js";

const router = Router();
router.use(requireAuth, requireRole("ADMIN"));
router.use("/categories", adminCategoriesRouter);

export default router;
