import { z } from "zod";
import { INVOICE_STATUSES } from "../../config/constants.js";

const idParams = z.object({
  id: z.coerce.number().int().positive()
});

const amountField = z.coerce.number().min(0).optional();

export const invoiceParamsSchema = {
  params: idParams
};

export const createInvoiceSchema = {
  body: z.object({
    contract_id: z.coerce.number().int().positive(),
    billing_month: z.string().min(7, "Billing month is required"),
    rent_amount: amountField,
    water_amount: amountField,
    electricity_amount: amountField,
    other_amount: amountField,
    discount_amount: amountField,
    penalty_amount: amountField,
    due_date: z.string().optional().nullable(),
    issued_date: z.string().optional().nullable(),
    notes: z.string().trim().optional().nullable()
  })
};

export const generateMonthlyInvoicesSchema = {
  body: z.object({
    billing_month: z.string().min(7, "Billing month is required"),
    other_amount: amountField,
    discount_amount: amountField,
    penalty_amount: amountField,
    due_date: z.string().optional().nullable(),
    issued_date: z.string().optional().nullable()
  })
};

export const patchInvoiceStatusSchema = {
  params: idParams,
  body: z.object({
    invoice_status: z.enum(INVOICE_STATUSES),
    notes: z.string().trim().optional().nullable()
  })
};
