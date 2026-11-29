import { Router } from "express";
import { validate, validateParams } from "../../middleware/validate.js";
import {
  createCategorySchema,
  updateCategorySchema,
} from "../../schemas/category.js";
import { idParamSchema } from "../../schemas/common.js";
import {
  createCategory,
  listAllCategories,
  updateCategory,
} from "../../services/contentService.js";

const router = Router();

router.get("/", async (req, res) => {
  const categories = await listAllCategories();
  return res.status(200).json({ categories });
});

router.post("/", validate(createCategorySchema), async (req, res) => {
  const category = await createCategory(req.body);
  return res.status(201).json({ category });
});

router.patch(
  "/:id",
  validateParams(idParamSchema),
  validate(updateCategorySchema),
  async (req, res) => {
    const { id } = req.params as { id: string };
    const category = await updateCategory(id, req.body);
    return res.status(200).json({ category });
  },
);

export default router;
