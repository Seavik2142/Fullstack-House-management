import { z } from "zod";
import { CURRENCIES } from "../../config/constants.js";

export const updateSettingsSchema = {
  body: z.object({
    business_name: z.string().trim().min(2),
    logo_url: z.union([z.string().url(), z.literal(""), z.null()]).optional(),
    phone: z.string().trim().min(6),
    address: z.string().trim().min(2),
    default_currency: z.enum(CURRENCIES),
    language: z.string().trim().min(2),
    water_price_per_unit: z.coerce.number().min(0),
    electricity_price_per_unit: z.coerce.number().min(0),
    invoice_prefix: z.string().trim().min(2),
    receipt_footer: z.string().trim().optional().nullable(),
    bank_account_details: z.string().trim().optional().nullable(),
    bank_payment_image_url: z.string().trim().optional().nullable(),
    late_fee_default: z.coerce.number().min(0),
    contract_expiry_alert_days: z.coerce.number().int().min(0),
    unpaid_invoice_alert_days: z.coerce.number().int().min(0)
  })
};
