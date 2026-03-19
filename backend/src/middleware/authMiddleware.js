import { query } from "../db/query.js";
import { AppError } from "../utils/appError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { verifyToken } from "../utils/jwt.js";

export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AppError(401, "Authentication required");
  }

  const token = authHeader.replace("Bearer ", "").trim();
  let payload;

  try {
    payload = verifyToken(token);
  } catch (_error) {
    throw new AppError(401, "Invalid or expired token");
  }

  const { rows } = await query(
    `SELECT id, full_name, username, role, is_active, created_at, updated_at
     FROM users
     WHERE id = $1`,
    [payload.sub]
  );

  const user = rows[0];

  if (!user || !user.is_active) {
    throw new AppError(401, "User account is inactive");
  }

  req.user = user;
  next();
});

export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new AppError(403, "You do not have permission to perform this action"));
  }

  return next();
};
