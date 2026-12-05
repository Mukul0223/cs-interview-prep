import * as z from "zod";

export const optionSchema = z.strictObject({
  text: z.string().trim().min(1).max(300),
  isCorrect: z.boolean(),
});

export const optionsSchema = z
  .array(optionSchema)
  .min(2)
  .max(6)
  .refine((opts) => opts.filter((o) => o.isCorrect).length === 1, {
    message: "Exactly one option must be correct",
  })
  .refine(
    (opts) =>
      new Set(opts.map((o) => o.text.toLowerCase())).size === opts.length,
    { message: "Option texts must be different from each other" },
  );

export const createQuestionSchema = z.strictObject({
  categoryId: z.uuid(),
  prompt: z.string().trim().min(1).max(1000),
  explanation: z.string().trim().min(1).max(2000),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
  options: optionsSchema,
});

export const updateQuestionSchema = z
  .strictObject({
    categoryId: z.uuid().optional(),
    prompt: z.string().trim().min(1).max(1000).optional(),
    explanation: z.string().trim().min(1).max(2000).optional(),
    difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).optional(),
    isActive: z.boolean().optional(),
    options: optionsSchema.optional(),
  })
  .refine((d) => Object.values(d).some((v) => v !== undefined), {
    message: "At least one field must be provided",
  });

export const listQuestionsQuerySchema = z.object({
  category: z.string().min(1).max(50).optional(),
  isActive: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
});

export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
export type UpdateQuestionInput = z.infer<typeof updateQuestionSchema>;
export type ListQuestionsQuery = z.infer<typeof listQuestionsQuerySchema>;
