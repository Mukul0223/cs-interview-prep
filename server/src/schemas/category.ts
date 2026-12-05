import * as z from "zod";
import { slugSchema } from "./common.js";

export const createCategorySchema = z.strictObject({
  slug: slugSchema,
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(500),
  sortOrder: z.number().int().min(0).max(1000).default(0),
});

export const updateCategorySchema = z
  .strictObject({
    name: z.string().trim().min(1).max(100).optional(),
    description: z.string().trim().min(1).max(500).optional(),
    sortOrder: z.number().int().min(0).max(1000).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one field must be provided",
  });
