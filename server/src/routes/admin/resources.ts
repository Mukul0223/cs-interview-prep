import { Router } from "express";
import {
  createResource,
  deleteResource,
  listAllResources,
  updateResource,
} from "../../services/resourceService.js";
import { validate, validateParams } from "../../middleware/validate.js";
import {
  createResourceSchema,
  updateResourceSchema,
} from "../../schemas/resource.js";
import { idParamSchema } from "../../schemas/common.js";

const router = Router();

router.get("/", async (req, res) => {
  const resources = await listAllResources();
  res.status(200).json({ resources });
});

router.post("/", validate(createResourceSchema), async (req, res) => {
  const input = req.body;
  const authorId = req.auth!.userId;
  const resource = await createResource(input, authorId);

  res.status(201).json({ resource });
});

router.patch(
  "/:id",
  validateParams(idParamSchema),
  validate(updateResourceSchema),
  async (req, res) => {
    const { id } = req.params as { id: string };
    const input = req.body;
    const resource = await updateResource(id, input);

    res.status(200).json({ resource });
  },
);

router.delete("/:id", validateParams(idParamSchema), async (req, res) => {
  const { id } = req.params as { id: string };
  await deleteResource(id);

  res.status(204).end();
});

export default router;
