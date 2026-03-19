import { AppError } from "../utils/appError.js";

export const errorHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      errors: error.errors
    });
  }

  if (error.code === "23505") {
    return res.status(409).json({
      success: false,
      message: "Duplicate value violates a unique constraint",
      errors: [{ path: "database", message: error.detail || "Unique constraint violation" }]
    });
  }

  if (error.code === "23503") {
    return res.status(409).json({
      success: false,
      message: "This record is linked to other records and cannot be changed",
      errors: [{ path: "database", message: error.detail || "Foreign key constraint violation" }]
    });
  }

  if (error.code === "22P02") {
    return res.status(400).json({
      success: false,
      message: "Invalid input format",
      errors: [{ path: "database", message: error.message }]
    });
  }

  console.error(error);

  return res.status(500).json({
    success: false,
    message: "Internal server error",
    errors: [{ path: "server", message: "An unexpected error occurred" }]
  });
};
