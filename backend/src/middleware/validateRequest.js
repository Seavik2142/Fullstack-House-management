import { AppError } from "../utils/appError.js";

const flattenIssues = (issues) =>
  issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message
  }));

export const validateRequest = (schemas = {}) => (req, _res, next) => {
  const errors = [];

  for (const [key, schema] of Object.entries(schemas)) {
    const result = schema.safeParse(req[key]);

    if (!result.success) {
      errors.push(...flattenIssues(result.error.issues));
      continue;
    }

    req[key] = result.data;
  }

  if (errors.length > 0) {
    return next(new AppError(400, "Validation failed", errors));
  }

  return next();
};
