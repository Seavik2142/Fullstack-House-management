import { query, withTransaction } from "../../db/query.js";
import { AppError } from "../../utils/appError.js";
import { logActivity } from "../../utils/activityLogger.js";

const roomDetailsSelect = `
  r.id,
  r.room_number,
  r.floor,
  r.building_block,
  r.room_type,
  r.rent_price,
  r.deposit_amount,
  r.status,
  r.size,
  r.notes,
  r.created_at,
  r.updated_at,
  active_contract.id AS active_contract_id,
  active_contract.start_date AS active_contract_start_date,
  active_contract.end_date AS active_contract_end_date,
  active_contract.contract_status AS active_contract_status,
  t.id AS tenant_id,
  t.full_name AS tenant_name,
  t.phone AS tenant_phone
`;

const roomListQuery = `
  SELECT ${roomDetailsSelect}
  FROM rooms r
  LEFT JOIN LATERAL (
    SELECT id, tenant_id, start_date, end_date, contract_status
    FROM contracts
    WHERE room_id = r.id AND contract_status = 'active'
    ORDER BY start_date DESC
    LIMIT 1
  ) AS active_contract ON TRUE
  LEFT JOIN tenants t ON t.id = active_contract.tenant_id
`;

export const listRooms = async ({ search, status, floor }) => {
  const clauses = [];
  const values = [];

  if (search) {
    values.push(`%${search}%`);
    clauses.push(`r.room_number ILIKE $${values.length}`);
  }

  if (status) {
    values.push(status);
    clauses.push(`r.status = $${values.length}`);
  }

  if (floor !== undefined) {
    values.push(floor);
    clauses.push(`r.floor = $${values.length}`);
  }

  const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const { rows } = await query(
    `${roomListQuery}
     ${whereClause}
     ORDER BY r.building_block, r.floor, r.room_number`,
    values
  );

  return rows;
};

export const getRoomById = async (id) => {
  const { rows } = await query(
    `${roomListQuery}
     WHERE r.id = $1`,
    [id]
  );

  if (!rows[0]) {
    throw new AppError(404, "Room not found");
  }

  return rows[0];
};

export const createRoom = async (payload, actorId) =>
  withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO rooms (
        room_number,
        floor,
        building_block,
        room_type,
        rent_price,
        deposit_amount,
        status,
        size,
        notes
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *`,
      [
        payload.room_number,
        payload.floor,
        payload.building_block,
        payload.room_type,
        payload.rent_price,
        payload.deposit_amount,
        payload.status,
        payload.size,
        payload.notes
      ]
    );

    await logActivity(client, {
      userId: actorId,
      action: "room.create",
      entityType: "room",
      entityId: rows[0].id,
      details: { room_number: rows[0].room_number }
    });

    return rows[0];
  });

export const updateRoom = async (id, payload, actorId) =>
  withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE rooms
       SET room_number = $1,
           floor = $2,
           building_block = $3,
           room_type = $4,
           rent_price = $5,
           deposit_amount = $6,
           status = $7,
           size = $8,
           notes = $9
       WHERE id = $10
       RETURNING *`,
      [
        payload.room_number,
        payload.floor,
        payload.building_block,
        payload.room_type,
        payload.rent_price,
        payload.deposit_amount,
        payload.status,
        payload.size,
        payload.notes,
        id
      ]
    );

    if (!rows[0]) {
      throw new AppError(404, "Room not found");
    }

    await logActivity(client, {
      userId: actorId,
      action: "room.update",
      entityType: "room",
      entityId: id,
      details: payload
    });

    return rows[0];
  });

export const deleteRoom = async (id, actorId) =>
  withTransaction(async (client) => {
    const { rows } = await client.query(
      `DELETE FROM rooms
       WHERE id = $1
       RETURNING id, room_number`,
      [id]
    );

    if (!rows[0]) {
      throw new AppError(404, "Room not found");
    }

    await logActivity(client, {
      userId: actorId,
      action: "room.delete",
      entityType: "room",
      entityId: id,
      details: rows[0]
    });

    return rows[0];
  });
