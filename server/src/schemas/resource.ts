import * as z from "zod";
import { slugSchema } from "./common.js";

const kindSchema = z.enum(["NOTE", "TABLE", "CHEATSHEET"]);

export const createResourceSchema = z.strictObject({
  categoryId: z.uuid().nullable().optional(),
  slug: slugSchema,
  title: z.string().trim().min(1).max(200),
  kind: kindSchema,
  bodyMarkdown: z.string().min(1).max(50000),
  isPublished: z.boolean().default(false),
});

export const updateResourceSchema = z
  .strictObject({
    categoryId: z.uuid().nullable().optional(),
    title: z.string().trim().min(1).max(200).optional(),
    kind: kindSchema.optional(),
    bodyMarkdown: z.string().min(1).max(50000).optional(),
    isPublished: z.boolean().optional(),
  })
  .refine((d) => Object.values(d).some((v) => v !== undefined), {
    message: "At least one field must be provided",
  });

export const listResourcesQuerySchema = z.object({
  category: z.string().min(1).max(50).optional(),
  kind: kindSchema.optional(),
});

export const slugParamSchema = z.object({ slug: slugSchema });

export type CreateResourceInput = z.infer<typeof createResourceSchema>;
export type UpdateResourceInput = z.infer<typeof updateResourceSchema>;
export type ListResourcesQuery = z.infer<typeof listResourcesQuerySchema>;
