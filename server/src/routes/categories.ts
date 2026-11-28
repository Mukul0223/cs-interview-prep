import { Router } from "express";
import { listActiveCategories } from "../services/contentService.js";

const router = Router();

router.get("/", async (req, res) => {
  const categories = await listActiveCategories();
  return res.status(200).json({ categories });
});

export default router;
