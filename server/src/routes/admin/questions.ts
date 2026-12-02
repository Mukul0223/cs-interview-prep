import { Router } from "express";
import {
  validate,
  validateParams,
  validateQuery,
} from "../../middleware/validate.js";
import {
  createQuestionSchema,
  ListQuestionsQuery,
  listQuestionsQuerySchema,
  updateQuestionSchema,
} from "../../schemas/question.js";
import {
  createQuestion,
  deactivateQuestion,
  listQuestions,
  updateQuestion,
} from "../../services/questionService.js";
import { idParamSchema } from "../../schemas/common.js";

const router = Router();

router.get("/", validateQuery(listQuestionsQuerySchema), async (req, res) => {
  res
    .status(200)
    .json(await listQuestions(res.locals.query as ListQuestionsQuery));
});

router.post("/", validate(createQuestionSchema), async (req, res) => {
  const input = req.body;
  const question = await createQuestion(input);
  res.status(201).json({ question });
});

router.patch(
  "/:id",
  validateParams(idParamSchema),
  validate(updateQuestionSchema),
  async (req, res) => {
    const { id } = req.params as { id: string };
    const input = req.body;
    const question = await updateQuestion(id, input);

    res.status(200).json({ question });
  },
);

router.delete("/:id", validateParams(idParamSchema), async (req, res) => {
  const { id } = req.params as { id: string };
  await deactivateQuestion(id);

  res.status(204).end();
});

export default router;
