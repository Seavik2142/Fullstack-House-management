import { query, withTransaction } from "../../db/query.js";
import { AppError } from "../../utils/appError.js";
import { logActivity } from "../../utils/activityLogger.js";
import { normalizeBillingMonth } from "../../utils/date.js";

const utilitySelectSql = `
  SELECT
    ur.*,
    r.room_number,
    r.building_block,
    r.floor,
    u.full_name AS recorded_by_name
  FROM utility_readings ur
  INNER JOIN rooms r ON r.id = ur.room_id
  INNER JOIN users u ON u.id = ur.recorded_by
`;

const getUtilityDefaults = async (db) => {
  const { rows } = await db.query(
    `SELECT water_price_per_unit, electricity_price_per_unit
     FROM settings
     WHERE id = 1`
  );

  return rows[0] || { water_price_per_unit: 0, electricity_price_per_unit: 0 };
};

const getPreviousReadings = async (db, roomId, billingMonth) => {
  const { rows } = await db.query(
    `SELECT current_water_reading, current_electricity_reading
     FROM utility_readings
     WHERE room_id = $1 AND billing_month < $2
     ORDER BY billing_month DESC
     LIMIT 1`,
    [roomId, billingMonth]
  );

  return rows[0] || {
    current_water_reading: 0,
    current_electricity_reading: 0
  };
};

const getUtilityReadingByIdInternal = async (db, id) => {
  const { rows } = await db.query(
    `${utilitySelectSql}
     WHERE ur.id = $1`,
    [id]
  );

  return rows[0];
};

const normalizePayload = async (db, payload) => {
  const billingMonth = normalizeBillingMonth(payload.billing_month);

  if (!billingMonth) {
    throw new AppError(400, "Billing month format is invalid");
  }

  const roomResult = await db.query(`SELECT id FROM rooms WHERE id = $1`, [payload.room_id]);

  if (!roomResult.rows[0]) {
    throw new AppError(404, "Room not found");
  }

  const defaults = await getUtilityDefaults(db);
  const previousReadings = await getPreviousReadings(db, payload.room_id, billingMonth);

  const normalized = {
    room_id: payload.room_id,
    billing_month: billingMonth,
    previous_water_reading:
      payload.previous_water_reading ?? Number(previousReadings.current_water_reading || 0),
    current_water_reading: payload.current_water_reading,
    water_price_per_unit:
      payload.water_price_per_unit ?? Number(defaults.water_price_per_unit || 0),
    previous_electricity_reading:
      payload.previous_electricity_reading ?? Number(previousReadings.current_electricity_reading || 0),
    current_electricity_reading: payload.current_electricity_reading,
    electricity_price_per_unit:
      payload.electricity_price_per_unit ?? Number(defaults.electricity_price_per_unit || 0)
  };

  if (normalized.current_water_reading < normalized.previous_water_reading) {
    throw new AppError(400, "Current water reading cannot be lower than previous reading");
  }

  if (normalized.current_electricity_reading < normalized.previous_electricity_reading) {
    throw new AppError(400, "Current electricity reading cannot be lower than previous reading");
  }

  return normalized;
};

export const listUtilities = async ({ billing_month, room_id }) => {
  const values = [];
  const filters = [];

  if (billing_month) {
    values.push(normalizeBillingMonth(billing_month));
    filters.push(`ur.billing_month = $${values.length}`);
  }

  if (room_id) {
    values.push(room_id);
    filters.push(`ur.room_id = $${values.length}`);
  }

  const whereClause = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
  const { rows } = await query(
    `${utilitySelectSql}
     ${whereClause}
     ORDER BY ur.billing_month DESC, r.room_number ASC`,
    values
  );

  return rows;
};

export const createUtility = async (payload, actorId) =>
  withTransaction(async (client) => {
    const normalized = await normalizePayload(client, payload);

    const { rows } = await client.query(
      `INSERT INTO utility_readings (
        room_id,
        billing_month,
        previous_water_reading,
        current_water_reading,
        water_price_per_unit,
        previous_electricity_reading,
        current_electricity_reading,
        electricity_price_per_unit,
        recorded_by
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id`,
      [
        normalized.room_id,
        normalized.billing_month,
        normalized.previous_water_reading,
        normalized.current_water_reading,
        normalized.water_price_per_unit,
        normalized.previous_electricity_reading,
        normalized.current_electricity_reading,
        normalized.electricity_price_per_unit,
        actorId
      ]
    );

    await logActivity(client, {
      userId: actorId,
      action: "utility.create",
      entityType: "utility_reading",
      entityId: rows[0].id,
      details: {
        room_id: normalized.room_id,
        billing_month: normalized.billing_month
      }
    });

    return getUtilityReadingByIdInternal(client, rows[0].id);
  });

export const updateUtility = async (id, payload, actorId) =>
  withTransaction(async (client) => {
    const existing = await getUtilityReadingByIdInternal(client, id);

    if (!existing) {
      throw new AppError(404, "Utility reading not found");
    }

    const normalized = await normalizePayload(client, payload);

    await client.query(
      `UPDATE utility_readings
       SET room_id = $1,
           billing_month = $2,
           previous_water_reading = $3,
           current_water_reading = $4,
           water_price_per_unit = $5,
           previous_electricity_reading = $6,
           current_electricity_reading = $7,
           electricity_price_per_unit = $8
       WHERE id = $9`,
      [
        normalized.room_id,
        normalized.billing_month,
        normalized.previous_water_reading,
        normalized.current_water_reading,
        normalized.water_price_per_unit,
        normalized.previous_electricity_reading,
        normalized.current_electricity_reading,
        normalized.electricity_price_per_unit,
        id
      ]
    );

    await logActivity(client, {
      userId: actorId,
      action: "utility.update",
      entityType: "utility_reading",
      entityId: id,
      details: normalized
    });

    return getUtilityReadingByIdInternal(client, id);
  });
