import { withTransaction, query } from "../../db/query.js";
import { AppError } from "../../utils/appError.js";
import { logActivity } from "../../utils/activityLogger.js";

export const getSettings = async () => {
  const { rows } = await query(`SELECT * FROM settings WHERE id = 1`);

  if (!rows[0]) {
    throw new AppError(404, "Settings not found");
  }

  return rows[0];
};

export const updateSettings = async (payload, actorId) =>
  withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE settings
       SET business_name = $1,
           logo_url = $2,
           phone = $3,
           address = $4,
           default_currency = $5,
           language = $6,
           water_price_per_unit = $7,
           electricity_price_per_unit = $8,
           invoice_prefix = $9,
           receipt_footer = $10,
           bank_account_details = $11,
           bank_payment_image_url = $12,
           late_fee_default = $13,
           contract_expiry_alert_days = $14,
           unpaid_invoice_alert_days = $15
       WHERE id = 1
       RETURNING *`,
      [
        payload.business_name,
        payload.logo_url || null,
        payload.phone,
        payload.address,
        payload.default_currency,
        payload.language,
        payload.water_price_per_unit,
        payload.electricity_price_per_unit,
        payload.invoice_prefix,
        payload.receipt_footer || null,
        payload.bank_account_details || null,
        payload.bank_payment_image_url || null,
        payload.late_fee_default,
        payload.contract_expiry_alert_days,
        payload.unpaid_invoice_alert_days
      ]
    );

    if (!rows[0]) {
      throw new AppError(404, "Settings not found");
    }

    await logActivity(client, {
      userId: actorId,
      action: "settings.update",
      entityType: "settings",
      entityId: 1,
      details: { business_name: payload.business_name }
    });

    return rows[0];
  });
