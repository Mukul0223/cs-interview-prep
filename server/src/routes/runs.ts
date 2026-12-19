import { Router } from "express";
import { startRunSchema } from "../schemas/run.js";
import { validate } from "../middleware/validate.js";
import { startRun } from "../services/runService.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { unauthenticated } from "../utils/errors.js";

const router = Router();

router.use(requireAuth);
router.post("/", validate(startRunSchema), async (req, res) => {
  const userId = req.auth?.userId;
  if (!userId) {
    throw unauthenticated();
  }
  const result = await startRun(req.auth?.userId!, req.body.categoryId);
  res.status(201).json(result);
});

export default router;
