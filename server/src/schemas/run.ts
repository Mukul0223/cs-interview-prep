import * as z from "zod";

export const startRunSchema = z.strictObject({
  categoryId: z.uuid(),
});

export const runIdParamsSchema = z.strictObject({
  runId: z.uuid(),
});
