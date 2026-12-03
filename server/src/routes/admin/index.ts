import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth.js";
import { requireRole } from "../../middleware/requireRole.js";
import adminCategoriesRouter from "./categories.js";
import adminQuestionsRouter from "./questions.js";
import adminResourceRouter from "./resources.js";

const router = Router();
router.use(requireAuth, requireRole("ADMIN"));
router.use("/categories", adminCategoriesRouter);
router.use("/questions", adminQuestionsRouter);
router.use("/resources", adminResourceRouter);

export default router;
