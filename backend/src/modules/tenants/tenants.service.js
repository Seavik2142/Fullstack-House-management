import { query, withTransaction } from "../../db/query.js";
import { AppError } from "../../utils/appError.js";
import { logActivity } from "../../utils/activityLogger.js";

const tenantListSql = `
  SELECT
    t.*,
    active_contract.id AS active_contract_id,
    active_contract.start_date AS contract_start_date,
    active_contract.end_date AS contract_end_date,
    r.id AS room_id,
    r.room_number
  FROM tenants t
  LEFT JOIN LATERAL (
    SELECT id, room_id, start_date, end_date
    FROM contracts
    WHERE tenant_id = t.id AND contract_status = 'active'
    LIMIT 1
  ) AS active_contract ON TRUE
  LEFT JOIN rooms r ON r.id = active_contract.room_id
`;

export const listTenants = async ({ search }) => {
  const values = [];
  const where = [];

  if (search) {
    values.push(`%${search}%`);
    where.push(`(t.full_name ILIKE $${values.length} OR t.phone ILIKE $${values.length})`);
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const { rows } = await query(
    `${tenantListSql}
     ${whereClause}
     ORDER BY t.created_at DESC`,
    values
  );

  return rows;
};

export const getTenantById = async (id) => {
  const { rows } = await query(
    `${tenantListSql}
     WHERE t.id = $1`,
    [id]
  );

  if (!rows[0]) {
    throw new AppError(404, "Tenant not found");
  }

  return rows[0];
};

export const createTenant = async (payload, actorId) =>
  withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO tenants (
        full_name,
        gender,
        phone,
        national_id,
        date_of_birth,
        address,
        emergency_contact_name,
        emergency_contact_phone,
        move_in_date,
        photo_url,
        notes
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *`,
      [
        payload.full_name,
        payload.gender,
        payload.phone,
        payload.national_id || null,
        payload.date_of_birth || null,
        payload.address,
        payload.emergency_contact_name || null,
        payload.emergency_contact_phone || null,
        payload.move_in_date,
        payload.photo_url || null,
        payload.notes || null
      ]
    );

    await logActivity(client, {
      userId: actorId,
      action: "tenant.create",
      entityType: "tenant",
      entityId: rows[0].id,
      details: { full_name: rows[0].full_name }
    });

    return rows[0];
  });

export const updateTenant = async (id, payload, actorId) =>
  withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE tenants
       SET full_name = $1,
           gender = $2,
           phone = $3,
           national_id = $4,
           date_of_birth = $5,
           address = $6,
           emergency_contact_name = $7,
           emergency_contact_phone = $8,
           move_in_date = $9,
           photo_url = $10,
           notes = $11
       WHERE id = $12
       RETURNING *`,
      [
        payload.full_name,
        payload.gender,
        payload.phone,
        payload.national_id || null,
        payload.date_of_birth || null,
        payload.address,
        payload.emergency_contact_name || null,
        payload.emergency_contact_phone || null,
        payload.move_in_date,
        payload.photo_url || null,
        payload.notes || null,
        id
      ]
    );

    if (!rows[0]) {
      throw new AppError(404, "Tenant not found");
    }

    await logActivity(client, {
      userId: actorId,
      action: "tenant.update",
      entityType: "tenant",
      entityId: id,
      details: payload
    });

    return rows[0];
  });

export const deleteTenant = async (id, actorId) =>
  withTransaction(async (client) => {
    const { rows } = await client.query(
      `DELETE FROM tenants
       WHERE id = $1
       RETURNING id, full_name`,
      [id]
    );

    if (!rows[0]) {
      throw new AppError(404, "Tenant not found");
    }

    await logActivity(client, {
      userId: actorId,
      action: "tenant.delete",
      entityType: "tenant",
      entityId: id,
      details: rows[0]
    });

    return rows[0];
  });
