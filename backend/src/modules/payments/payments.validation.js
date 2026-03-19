import { z } from "zod";
import { PAYMENT_METHODS } from "../../config/constants.js";

export const createPaymentSchema = {
  body: z.object({
    invoice_id: z.coerce.number().int().positive(),
    payment_date: z.string().optional().nullable(),
    payment_method: z.enum(PAYMENT_METHODS),
    amount: z.coerce.number().positive("Payment amount must be greater than zero"),
    reference_no: z.string().trim().optional().nullable(),
    notes: z.string().trim().optional().nullable()
  })
};
