import { query, withTransaction } from "../../db/query.js";
import { AppError } from "../../utils/appError.js";
import { logActivity } from "../../utils/activityLogger.js";
import { normalizeDateInput, today } from "../../utils/date.js";

const toNumber = (value) => Number(value || 0);

const deriveInvoiceStatus = (totalAmount, paidAmount) => {
  if (paidAmount >= totalAmount) {
    return "paid";
  }

  if (paidAmount > 0) {
    return "partial";
  }

  return "unpaid";
};

const paymentListSql = `
  SELECT
    p.*,
    i.invoice_number,
    i.invoice_status,
    r.room_number,
    t.full_name AS tenant_name,
    u.full_name AS received_by_name
  FROM payments p
  INNER JOIN invoices i ON i.id = p.invoice_id
  INNER JOIN rooms r ON r.id = i.room_id
  INNER JOIN tenants t ON t.id = i.tenant_id
  INNER JOIN users u ON u.id = p.received_by
`;

const getPaymentByIdInternal = async (db, id) => {
  const { rows } = await db.query(
    `${paymentListSql}
     WHERE p.id = $1`,
    [id]
  );

  return rows[0];
};

export const listPayments = async ({ invoice_id, start_date, end_date }) => {
  const values = [];
  const filters = [];

  if (invoice_id) {
    values.push(invoice_id);
    filters.push(`p.invoice_id = $${values.length}`);
  }

  if (start_date) {
    values.push(normalizeDateInput(start_date));
    filters.push(`p.payment_date >= $${values.length}`);
  }

  if (end_date) {
    values.push(normalizeDateInput(end_date));
    filters.push(`p.payment_date <= $${values.length}`);
  }

  const whereClause = filters.length > 0 ? `WHERE ${filters.join(" AND ")}` : "";
  const { rows } = await query(
    `${paymentListSql}
     ${whereClause}
     ORDER BY p.payment_date DESC, p.created_at DESC`,
    values
  );

  return rows;
};

export const createPayment = async (payload, actorId) =>
  withTransaction(async (client) => {
    const { rows: invoiceRows } = await client.query(
      `SELECT id, invoice_number, total_amount, paid_amount, balance_due, invoice_status
       FROM invoices
       WHERE id = $1`,
      [payload.invoice_id]
    );

    const invoice = invoiceRows[0];

    if (!invoice) {
      throw new AppError(404, "Invoice not found");
    }

    if (invoice.invoice_status === "cancelled") {
      throw new AppError(409, "Cannot record payment for a cancelled invoice");
    }

    const balanceDue = toNumber(invoice.balance_due);

    if (payload.amount > balanceDue) {
      throw new AppError(409, "Payment amount exceeds the invoice balance due");
    }

    const paymentDate = normalizeDateInput(payload.payment_date) || today();

    const { rows } = await client.query(
      `INSERT INTO payments (
        invoice_id,
        payment_date,
        payment_method,
        amount,
        reference_no,
        notes,
        received_by
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id`,
      [
        payload.invoice_id,
        paymentDate,
        payload.payment_method,
        payload.amount,
        payload.reference_no || null,
        payload.notes || null,
        actorId
      ]
    );

    const updatedPaidAmount = toNumber(invoice.paid_amount) + payload.amount;
    const nextInvoiceStatus = deriveInvoiceStatus(toNumber(invoice.total_amount), updatedPaidAmount);

    await client.query(
      `UPDATE invoices
       SET paid_amount = $1,
           invoice_status = $2
       WHERE id = $3`,
      [updatedPaidAmount, nextInvoiceStatus, payload.invoice_id]
    );

    await logActivity(client, {
      userId: actorId,
      action: "payment.create",
      entityType: "payment",
      entityId: rows[0].id,
      details: {
        invoice_id: payload.invoice_id,
        amount: payload.amount,
        payment_method: payload.payment_method
      }
    });

    return getPaymentByIdInternal(client, rows[0].id);
  });
