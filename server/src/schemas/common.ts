import * as z from "zod";

export const idParamSchema = z.object({ id: z.uuid() });

export const slugSchema = z
  .string()
  .min(2)
  .max(50)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use lowercase letters, digits and single hyphens",
  );
