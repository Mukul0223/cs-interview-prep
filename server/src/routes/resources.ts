import { Router } from "express";
import { validateParams, validateQuery } from "../middleware/validate.js";
import {
  listResourcesQuerySchema,
  slugParamSchema,
} from "../schemas/resource.js";
import {
  getPublishedResourceBySlug,
  listPublishedResources,
} from "../services/resourceService.js";

const router = Router();

router.get("/", validateQuery(listResourcesQuerySchema), async (_req, res) => {
  const resources = await listPublishedResources(res.locals.query);
  res.status(200).json({ resources });
});

router.get("/:slug", validateParams(slugParamSchema), async (req, res) => {
  const { slug } = req.params as { slug: string };
  const resource = await getPublishedResourceBySlug(slug);

  res.status(200).json({ resource });
});

export default router;
