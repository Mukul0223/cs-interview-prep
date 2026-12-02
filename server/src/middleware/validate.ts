import { Request, Response, NextFunction } from "express";
import * as z from "zod";
import { validationFailed } from "../utils/errors.js";

function formatIssues(error: z.ZodError) {
  return error.issues.flatMap((issue) => {
    if (issue.code === "unrecognized_keys") {
      return issue.keys.map((key) => ({
        field: [...issue.path, key].join("."),
        message: "Unknown field",
      }));
    }
    return [{ field: issue.path.join("."), message: issue.message }];
  });
}

export const validate = <T extends z.ZodType>(schema: T) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      return next(validationFailed(formatIssues(result.error)));
    }
    req.body = result.data;
    next();
  };
};

export const validateParams = <T extends z.ZodType>(schema: T) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.params);

    if (!result.success) {
      return next(validationFailed(formatIssues(result.error)));
    }
    req.params = result.data as Request["params"];
    next();
  };
};

export const validateQuery = <T extends z.ZodType>(schema: T) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      return next(validationFailed(formatIssues(result.error)));
    }

    res.locals.query = result.data as Request["query"];
    next();
  };
};
