import { sendSuccess } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import {
  createInvoice,
  generateMonthlyInvoices,
  getInvoiceById,
  listInvoices,
  updateInvoiceStatus
} from "./invoices.service.js";

export const getInvoices = asyncHandler(async (req, res) => {
  const data = await listInvoices({
    status: req.query.status,
    billing_month: req.query.billing_month,
    room_id: req.query.room_id ? Number(req.query.room_id) : undefined,
    tenant_id: req.query.tenant_id ? Number(req.query.tenant_id) : undefined
  });

  return sendSuccess(res, {
    message: "Invoices fetched successfully",
    data
  });
});

export const getInvoice = asyncHandler(async (req, res) => {
  const data = await getInvoiceById(req.params.id);

  return sendSuccess(res, {
    message: "Invoice fetched successfully",
    data
  });
});

export const postInvoice = asyncHandler(async (req, res) => {
  const data = await createInvoice(req.body, req.user.id);

  return sendSuccess(res, {
    status: 201,
    message: "Invoice created successfully",
    data
  });
});

export const postGenerateMonthlyInvoices = asyncHandler(async (req, res) => {
  const data = await generateMonthlyInvoices(req.body, req.user.id);

  return sendSuccess(res, {
    status: 201,
    message: "Monthly invoices generated successfully",
    data
  });
});

export const patchInvoiceStatus = asyncHandler(async (req, res) => {
  const data = await updateInvoiceStatus(req.params.id, req.body, req.user.id);

  return sendSuccess(res, {
    message: "Invoice status updated successfully",
    data
  });
});
