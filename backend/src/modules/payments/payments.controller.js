import { sendSuccess } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { createPayment, listPayments } from "./payments.service.js";

export const getPayments = asyncHandler(async (req, res) => {
  const data = await listPayments({
    invoice_id: req.query.invoice_id ? Number(req.query.invoice_id) : undefined,
    start_date: req.query.start_date,
    end_date: req.query.end_date
  });

  return sendSuccess(res, {
    message: "Payments fetched successfully",
    data
  });
});

export const postPayment = asyncHandler(async (req, res) => {
  const data = await createPayment(req.body, req.user.id);

  return sendSuccess(res, {
    status: 201,
    message: "Payment recorded successfully",
    data
  });
});
