import * as z from "zod";

export const createCategorySchema = z.object({
  slug: z
    .stringFormat("slug-id", /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .min(2)
    .max(50),
  name: z.string().min(1).max(100),
  description: z.string().min(1).max(500),
  sortOrder: z.number().int().min(0).max(1000).default(0),
});

export const updateCategorySchema = z
  .strictObject({
    name: z.string().min(1).max(100).optional(),
    description: z.string().min(1).max(500).optional(),
    sortOrder: z.number().int().min(0).max(1000).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one field must be provided",
  });
