import { query, withTransaction } from "../../db/query.js";
import { AppError } from "../../utils/appError.js";
import { logActivity } from "../../utils/activityLogger.js";

const contractListSql = `
  SELECT
    c.*,
    t.full_name AS tenant_name,
    t.phone AS tenant_phone,
    r.room_number,
    r.building_block,
    r.floor,
    u.full_name AS created_by_name
  FROM contracts c
  INNER JOIN tenants t ON t.id = c.tenant_id
  INNER JOIN rooms r ON r.id = c.room_id
  INNER JOIN users u ON u.id = c.created_by
`;

const getContractRecord = async (db, id) => {
  const { rows } = await db.query(`SELECT * FROM contracts WHERE id = $1`, [id]);
  return rows[0];
};

const ensureRelatedRecords = async (db, roomId, tenantId) => {
  const roomResult = await db.query(`SELECT id, status, room_number FROM rooms WHERE id = $1`, [roomId]);
  const tenantResult = await db.query(`SELECT id, full_name FROM tenants WHERE id = $1`, [tenantId]);

  if (!roomResult.rows[0]) {
    throw new AppError(404, "Room not found");
  }

  if (!tenantResult.rows[0]) {
    throw new AppError(404, "Tenant not found");
  }

  return {
    room: roomResult.rows[0],
    tenant: tenantResult.rows[0]
  };
};

const ensureActiveRules = async (db, payload, excludeId = null) => {
  if (payload.contract_status !== "active") {
    return;
  }

  const { room } = await ensureRelatedRecords(db, payload.room_id, payload.tenant_id);

  if (room.status === "maintenance") {
    throw new AppError(409, "Cannot activate a contract for a room under maintenance");
  }

  const roomValues = excludeId ? [payload.room_id, excludeId] : [payload.room_id];
  const roomExclusion = excludeId ? `AND id <> $2` : "";
  const activeRoom = await db.query(
    `SELECT id
     FROM contracts
     WHERE room_id = $1
       AND contract_status = 'active'
       ${roomExclusion}
     LIMIT 1`,
    roomValues
  );

  const tenantValues = excludeId ? [payload.tenant_id, excludeId] : [payload.tenant_id];
  const tenantExclusion = excludeId ? `AND id <> $2` : "";
  const activeTenant = await db.query(
    `SELECT id
     FROM contracts
     WHERE tenant_id = $1
       AND contract_status = 'active'
       ${tenantExclusion}
     LIMIT 1`,
    tenantValues
  );

  if (activeRoom.rows[0]) {
    throw new AppError(409, "This room already has an active contract");
  }

  if (activeTenant.rows[0]) {
    throw new AppError(409, "This tenant already has an active contract");
  }
};

const syncRoomStatus = async (db, roomId) => {
  const { rows } = await db.query(`SELECT id, status FROM rooms WHERE id = $1`, [roomId]);
  const room = rows[0];

  if (!room) {
    return;
  }

  const activeResult = await db.query(
    `SELECT 1 FROM contracts WHERE room_id = $1 AND contract_status = 'active' LIMIT 1`,
    [roomId]
  );

  if (activeResult.rows[0]) {
    await db.query(`UPDATE rooms SET status = 'occupied' WHERE id = $1`, [roomId]);
    return;
  }

  if (room.status === "maintenance") {
    return;
  }

  const pendingResult = await db.query(
    `SELECT 1 FROM contracts WHERE room_id = $1 AND contract_status = 'pending' LIMIT 1`,
    [roomId]
  );

  const nextStatus = pendingResult.rows[0] ? "reserved" : "available";
  await db.query(`UPDATE rooms SET status = $1 WHERE id = $2`, [nextStatus, roomId]);
};

const getContractByIdInternal = async (db, id) => {
  const { rows } = await db.query(
    `${contractListSql}
     WHERE c.id = $1`,
    [id]
  );

  return rows[0];
};

export const listContracts = async ({ status, expiringWithin }) => {
  const values = [];
  const filters = [];

  if (status) {
    values.push(status);
    filters.push(`c.contract_status = $${values.length}`);
  }

  if (expiringWithin) {
    values.push(expiringWithin);
    filters.push(`c.end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + ($${values.length} || ' days')::interval`);
  }

  const whereClause = filters.length > 0 ? `WHERE ${filters.join(" AND ")}` : "";
  const { rows } = await query(
    `${contractListSql}
     ${whereClause}
     ORDER BY c.end_date ASC, c.created_at DESC`,
    values
  );

  return rows;
};

export const getContractById = async (id) => {
  const contract = await getContractByIdInternal({ query }, id);

  if (!contract) {
    throw new AppError(404, "Contract not found");
  }

  return contract;
};

export const createContract = async (payload, actorId) =>
  withTransaction(async (client) => {
    await ensureRelatedRecords(client, payload.room_id, payload.tenant_id);
    await ensureActiveRules(client, payload);

    const { rows } = await client.query(
      `INSERT INTO contracts (
        tenant_id,
        room_id,
        start_date,
        end_date,
        monthly_rent,
        deposit_amount,
        contract_status,
        terms,
        created_by
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *`,
      [
        payload.tenant_id,
        payload.room_id,
        payload.start_date,
        payload.end_date,
        payload.monthly_rent,
        payload.deposit_amount,
        payload.contract_status,
        payload.terms || null,
        actorId
      ]
    );

    await syncRoomStatus(client, payload.room_id);

    await logActivity(client, {
      userId: actorId,
      action: "contract.create",
      entityType: "contract",
      entityId: rows[0].id,
      details: {
        room_id: payload.room_id,
        tenant_id: payload.tenant_id,
        contract_status: payload.contract_status
      }
    });

    return getContractByIdInternal(client, rows[0].id);
  });

export const updateContract = async (id, payload, actorId) =>
  withTransaction(async (client) => {
    const existing = await getContractRecord(client, id);

    if (!existing) {
      throw new AppError(404, "Contract not found");
    }

    await ensureRelatedRecords(client, payload.room_id, payload.tenant_id);
    await ensureActiveRules(client, payload, id);

    await client.query(
      `UPDATE contracts
       SET tenant_id = $1,
           room_id = $2,
           start_date = $3,
           end_date = $4,
           monthly_rent = $5,
           deposit_amount = $6,
           contract_status = $7,
           terms = $8
       WHERE id = $9`,
      [
        payload.tenant_id,
        payload.room_id,
        payload.start_date,
        payload.end_date,
        payload.monthly_rent,
        payload.deposit_amount,
        payload.contract_status,
        payload.terms || null,
        id
      ]
    );

    if (existing.room_id !== payload.room_id) {
      await syncRoomStatus(client, existing.room_id);
    }

    await syncRoomStatus(client, payload.room_id);

    await logActivity(client, {
      userId: actorId,
      action: "contract.update",
      entityType: "contract",
      entityId: id,
      details: payload
    });

    return getContractByIdInternal(client, id);
  });

export const updateContractStatus = async (id, contractStatus, actorId) =>
  withTransaction(async (client) => {
    const existing = await getContractRecord(client, id);

    if (!existing) {
      throw new AppError(404, "Contract not found");
    }

    await ensureActiveRules(client, { ...existing, contract_status: contractStatus }, id);

    await client.query(
      `UPDATE contracts
       SET contract_status = $1
       WHERE id = $2`,
      [contractStatus, id]
    );

    await syncRoomStatus(client, existing.room_id);

    await logActivity(client, {
      userId: actorId,
      action: "contract.status",
      entityType: "contract",
      entityId: id,
      details: { contract_status: contractStatus }
    });

    return getContractByIdInternal(client, id);
  });
