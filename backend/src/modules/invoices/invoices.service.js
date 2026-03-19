import { query, withTransaction } from "../../db/query.js";
import { AppError } from "../../utils/appError.js";
import { logActivity } from "../../utils/activityLogger.js";
import { addDays, normalizeBillingMonth, normalizeDateInput } from "../../utils/date.js";

const toNumber = (value) => Number(value || 0);

const invoiceListSql = `
  SELECT
    i.*,
    r.room_number,
    r.building_block,
    t.full_name AS tenant_name,
    t.phone AS tenant_phone,
    c.start_date AS contract_start_date,
    c.end_date AS contract_end_date,
    u.full_name AS created_by_name
  FROM invoices i
  INNER JOIN rooms r ON r.id = i.room_id
  INNER JOIN tenants t ON t.id = i.tenant_id
  INNER JOIN contracts c ON c.id = i.contract_id
  INNER JOIN users u ON u.id = i.created_by
`;

const deriveInvoiceStatus = ({ totalAmount, paidAmount, forceCancelled = false }) => {
  if (forceCancelled) {
    return "cancelled";
  }

  if (paidAmount >= totalAmount) {
    return "paid";
  }

  if (paidAmount > 0) {
    return "partial";
  }

  return "unpaid";
};

const getInvoiceByIdInternal = async (db, id) => {
  const { rows } = await db.query(
    `${invoiceListSql}
     WHERE i.id = $1`,
    [id]
  );

  if (!rows[0]) {
    return null;
  }

  const paymentsResult = await db.query(
    `SELECT
       p.*,
       u.full_name AS received_by_name
     FROM payments p
     INNER JOIN users u ON u.id = p.received_by
     WHERE p.invoice_id = $1
     ORDER BY p.payment_date DESC, p.created_at DESC`,
    [id]
  );

  const settingsResult = await db.query(
    `SELECT business_name, logo_url, phone, address, default_currency, receipt_footer, bank_account_details, bank_payment_image_url
     FROM settings
     WHERE id = 1`
  );

  return {
    ...rows[0],
    payments: paymentsResult.rows,
    settings: settingsResult.rows[0] || null
  };
};

const getContractContext = async (db, contractId) => {
  const { rows } = await db.query(
    `SELECT
       c.*,
       r.room_number,
       r.building_block,
       t.full_name AS tenant_name
     FROM contracts c
     INNER JOIN rooms r ON r.id = c.room_id
     INNER JOIN tenants t ON t.id = c.tenant_id
     WHERE c.id = $1`,
    [contractId]
  );

  if (!rows[0]) {
    throw new AppError(404, "Contract not found");
  }

  if (rows[0].contract_status !== "active") {
    throw new AppError(409, "Invoices can only be created for active contracts");
  }

  return rows[0];
};

const getUtilityForInvoice = async (db, roomId, billingMonth) => {
  const { rows } = await db.query(
    `SELECT water_total, electricity_total
     FROM utility_readings
     WHERE room_id = $1 AND billing_month = $2`,
    [roomId, billingMonth]
  );

  return rows[0] || { water_total: 0, electricity_total: 0 };
};

const generateInvoiceNumber = async (db, billingMonth) => {
  const { rows: settingsRows } = await db.query(
    `SELECT invoice_prefix
     FROM settings
     WHERE id = 1`
  );

  const prefix = settingsRows[0]?.invoice_prefix || "INV";
  const monthKey = billingMonth.slice(0, 7).replace("-", "");
  const { rows } = await db.query(
    `SELECT COUNT(*)::int AS count
     FROM invoices
     WHERE billing_month = $1`,
    [billingMonth]
  );
  const sequence = String(rows[0].count + 1).padStart(4, "0");

  return `${prefix}-${monthKey}-${sequence}`;
};

const defaultDueDate = (billingMonth) => addDays(billingMonth, 4);

const createInvoiceRecord = async (db, payload, actorId) => {
  const billingMonth = normalizeBillingMonth(payload.billing_month);

  if (!billingMonth) {
    throw new AppError(400, "Billing month format is invalid");
  }

  const contract = await getContractContext(db, payload.contract_id);
  const utility = await getUtilityForInvoice(db, contract.room_id, billingMonth);
  const issuedDate = normalizeDateInput(payload.issued_date) || billingMonth;
  const dueDate = normalizeDateInput(payload.due_date) || defaultDueDate(billingMonth);
  const rentAmount = payload.rent_amount ?? toNumber(contract.monthly_rent);
  const waterAmount = payload.water_amount ?? toNumber(utility.water_total);
  const electricityAmount = payload.electricity_amount ?? toNumber(utility.electricity_total);
  const otherAmount = payload.other_amount ?? 0;
  const discountAmount = payload.discount_amount ?? 0;
  const penaltyAmount = payload.penalty_amount ?? 0;
  const totalAmount = rentAmount + waterAmount + electricityAmount + otherAmount - discountAmount + penaltyAmount;
  const invoiceStatus = deriveInvoiceStatus({ totalAmount, paidAmount: 0 });
  const invoiceNumber = await generateInvoiceNumber(db, billingMonth);

  const { rows } = await db.query(
    `INSERT INTO invoices (
      invoice_number,
      room_id,
      tenant_id,
      contract_id,
      billing_month,
      rent_amount,
      water_amount,
      electricity_amount,
      other_amount,
      discount_amount,
      penalty_amount,
      paid_amount,
      invoice_status,
      due_date,
      issued_date,
      notes,
      created_by
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
    RETURNING id`,
    [
      invoiceNumber,
      contract.room_id,
      contract.tenant_id,
      contract.id,
      billingMonth,
      rentAmount,
      waterAmount,
      electricityAmount,
      otherAmount,
      discountAmount,
      penaltyAmount,
      0,
      invoiceStatus,
      dueDate,
      issuedDate,
      payload.notes || null,
      actorId
    ]
  );

  await logActivity(db, {
    userId: actorId,
    action: "invoice.create",
    entityType: "invoice",
    entityId: rows[0].id,
    details: { invoice_number: invoiceNumber, contract_id: contract.id, billing_month: billingMonth }
  });

  return rows[0].id;
};

export const listInvoices = async ({ status, billing_month, room_id, tenant_id }) => {
  const values = [];
  const filters = [];

  if (status) {
    values.push(status);
    filters.push(`i.invoice_status = $${values.length}`);
  }

  if (billing_month) {
    values.push(normalizeBillingMonth(billing_month));
    filters.push(`i.billing_month = $${values.length}`);
  }

  if (room_id) {
    values.push(room_id);
    filters.push(`i.room_id = $${values.length}`);
  }

  if (tenant_id) {
    values.push(tenant_id);
    filters.push(`i.tenant_id = $${values.length}`);
  }

  const whereClause = filters.length > 0 ? `WHERE ${filters.join(" AND ")}` : "";
  const { rows } = await query(
    `${invoiceListSql}
     ${whereClause}
     ORDER BY i.billing_month DESC, i.created_at DESC`,
    values
  );

  return rows;
};

export const getInvoiceById = async (id) => {
  const invoice = await getInvoiceByIdInternal({ query }, id);

  if (!invoice) {
    throw new AppError(404, "Invoice not found");
  }

  return invoice;
};

export const createInvoice = async (payload, actorId) =>
  withTransaction(async (client) => {
    const invoiceId = await createInvoiceRecord(client, payload, actorId);
    return getInvoiceByIdInternal(client, invoiceId);
  });

export const generateMonthlyInvoices = async (payload, actorId) =>
  withTransaction(async (client) => {
    const billingMonth = normalizeBillingMonth(payload.billing_month);

    if (!billingMonth) {
      throw new AppError(400, "Billing month format is invalid");
    }

    const { rows: contracts } = await client.query(
      `SELECT id
       FROM contracts
       WHERE contract_status = 'active'
       ORDER BY room_id`
    );

    const generated = [];
    const skipped = [];

    for (const contract of contracts) {
      const existingInvoice = await client.query(
        `SELECT id
         FROM invoices
         WHERE contract_id = $1 AND billing_month = $2`,
        [contract.id, billingMonth]
      );

      if (existingInvoice.rows[0]) {
        skipped.push({ contract_id: contract.id, reason: "Invoice already exists" });
        continue;
      }

      const invoiceId = await createInvoiceRecord(
        client,
        {
          contract_id: contract.id,
          billing_month: billingMonth,
          other_amount: payload.other_amount ?? 0,
          discount_amount: payload.discount_amount ?? 0,
          penalty_amount: payload.penalty_amount ?? 0,
          due_date: payload.due_date,
          issued_date: payload.issued_date
        },
        actorId
      );

      const invoice = await getInvoiceByIdInternal(client, invoiceId);
      generated.push(invoice);
    }

    return {
      billing_month: billingMonth,
      generated_count: generated.length,
      skipped_count: skipped.length,
      generated,
      skipped
    };
  });

export const updateInvoiceStatus = async (id, payload, actorId) =>
  withTransaction(async (client) => {
    const existing = await getInvoiceByIdInternal(client, id);

    if (!existing) {
      throw new AppError(404, "Invoice not found");
    }

    const forceCancelled = payload.invoice_status === "cancelled";
    const nextStatus = forceCancelled
      ? "cancelled"
      : deriveInvoiceStatus({
          totalAmount: toNumber(existing.total_amount),
          paidAmount: toNumber(existing.paid_amount)
        });

    await client.query(
      `UPDATE invoices
       SET invoice_status = $1,
           notes = $2
       WHERE id = $3`,
      [nextStatus, payload.notes ?? existing.notes, id]
    );

    await logActivity(client, {
      userId: actorId,
      action: "invoice.status",
      entityType: "invoice",
      entityId: id,
      details: { invoice_status: nextStatus }
    });

    return getInvoiceByIdInternal(client, id);
  });
