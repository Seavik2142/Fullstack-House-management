import { withTransaction, query } from "../../db/query.js";
import { AppError } from "../../utils/appError.js";
import { logActivity } from "../../utils/activityLogger.js";
import { hashPassword } from "../../utils/password.js";

const userFields = `
  id,
  full_name,
  username,
  role,
  is_active,
  created_at,
  updated_at
`;

const getUserRecord = async (db, id) => {
  const { rows } = await db.query(`SELECT * FROM users WHERE id = $1`, [id]);
  return rows[0];
};

export const listUsers = async () => {
  const { rows } = await query(
    `SELECT ${userFields}
     FROM users
     ORDER BY created_at DESC`
  );

  return rows;
};

export const createUser = async (payload, actorId) =>
  withTransaction(async (client) => {
    const passwordHash = await hashPassword(payload.password);

    const { rows } = await client.query(
      `INSERT INTO users (full_name, username, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${userFields}`,
      [payload.full_name, payload.username, passwordHash, payload.role, payload.is_active]
    );

    await logActivity(client, {
      userId: actorId,
      action: "user.create",
      entityType: "user",
      entityId: rows[0].id,
      details: { username: rows[0].username, role: rows[0].role }
    });

    return rows[0];
  });

export const updateUser = async (id, payload, actorId) =>
  withTransaction(async (client) => {
    const existing = await getUserRecord(client, id);

    if (!existing) {
      throw new AppError(404, "User not found");
    }

    const { rows } = await client.query(
      `UPDATE users
       SET full_name = $1,
           username = $2,
           role = $3,
           is_active = $4
       WHERE id = $5
       RETURNING ${userFields}`,
      [
        payload.full_name ?? existing.full_name,
        payload.username ?? existing.username,
        payload.role ?? existing.role,
        payload.is_active ?? existing.is_active,
        id
      ]
    );

    await logActivity(client, {
      userId: actorId,
      action: "user.update",
      entityType: "user",
      entityId: id,
      details: payload
    });

    return rows[0];
  });

export const updateUserStatus = async (id, isActive, actorId) =>
  withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE users
       SET is_active = $1
       WHERE id = $2
       RETURNING ${userFields}`,
      [isActive, id]
    );

    if (!rows[0]) {
      throw new AppError(404, "User not found");
    }

    await logActivity(client, {
      userId: actorId,
      action: "user.status",
      entityType: "user",
      entityId: id,
      details: { is_active: isActive }
    });

    return rows[0];
  });

export const resetUserPassword = async (id, newPassword, actorId) =>
  withTransaction(async (client) => {
    const existing = await getUserRecord(client, id);

    if (!existing) {
      throw new AppError(404, "User not found");
    }

    const passwordHash = await hashPassword(newPassword);

    const { rows } = await client.query(
      `UPDATE users
       SET password_hash = $1
       WHERE id = $2
       RETURNING ${userFields}`,
      [passwordHash, id]
    );

    await logActivity(client, {
      userId: actorId,
      action: "user.reset_password",
      entityType: "user",
      entityId: id,
      details: { username: existing.username }
    });

    return rows[0];
  });
