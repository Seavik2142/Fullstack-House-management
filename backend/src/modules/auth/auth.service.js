import { query } from "../../db/query.js";
import { AppError } from "../../utils/appError.js";
import { comparePassword } from "../../utils/password.js";
import { signToken } from "../../utils/jwt.js";

const mapSafeUser = (user) => ({
  id: user.id,
  full_name: user.full_name,
  username: user.username,
  role: user.role,
  is_active: user.is_active,
  created_at: user.created_at,
  updated_at: user.updated_at
});

export const loginUser = async ({ username, password }) => {
  const { rows } = await query(
    `SELECT id, full_name, username, password_hash, role, is_active, created_at, updated_at
     FROM users
     WHERE username = $1`,
    [username]
  );

  const user = rows[0];

  if (!user || !user.is_active) {
    throw new AppError(401, "Invalid username or password");
  }

  const passwordMatches = await comparePassword(password, user.password_hash);

  if (!passwordMatches) {
    throw new AppError(401, "Invalid username or password");
  }

  return {
    token: signToken(user),
    user: mapSafeUser(user)
  };
};

export const getCurrentUser = async (userId) => {
  const { rows } = await query(
    `SELECT id, full_name, username, role, is_active, created_at, updated_at
     FROM users
     WHERE id = $1`,
    [userId]
  );

  if (!rows[0]) {
    throw new AppError(404, "User not found");
  }

  return mapSafeUser(rows[0]);
};
