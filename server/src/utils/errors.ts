import ApiError from "./ApiError.js";

export const unauthenticated = () =>
  new ApiError(401, "UNAUTHENTICATED", "Authentication required");

export const invalidCredentials = () =>
  new ApiError(401, "INVALID_CREDENTIALS", "Invalid email or password");

export const invalidRefreshToken = () =>
  new ApiError(401, "INVALID_REFRESH_TOKEN", "Token is invalid or expired");

export const emailTaken = () =>
  new ApiError(
    409,
    "EMAIL_TAKEN",
    "An account with this email already exists.",
  );

export const forbiddenOrigin = () =>
  new ApiError(403, "FORBIDDEN_ORIGIN", "Invalid or missing origin");

export const validationFailed = (details: unknown) =>
  new ApiError(400, "VALIDATION_ERROR", "Validation Failed", details);

export const invalidCurrentPassword = () =>
  new ApiError(
    401,
    "INVALID_CURRENT_PASSWORD",
    "Invalid or Incorrect current password",
  );

export const forbidden = () =>
  new ApiError(
    403,
    "FORBIDDEN",
    "You do not have permission to perform this action.",
  );

export const slugTaken = () =>
  new ApiError(409, "SLUG_TAKEN", "Slug already taken");

export const entityNotFound = () => new ApiError(404, "NOT_FOUND", "Not Found");

export const questionHasAnswers = () =>
  new ApiError(
    409,
    "QUESTION_HAS_ANSWERS",
    "This question already has recorded answers. Deactivate it and create a new one instead.",
  );

export const noActiveQuestions = () =>
  new ApiError(
    409,
    "NO_ACTIVE_QUESTIONS",
    "This category has no questions yet.",
  );
