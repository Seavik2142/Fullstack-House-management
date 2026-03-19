import { z } from "zod";
import { CONTRACT_STATUSES } from "../../config/constants.js";

const idParams = z.object({
  id: z.coerce.number().int().positive()
});

const contractBody = z
  .object({
    tenant_id: z.coerce.number().int().positive(),
    room_id: z.coerce.number().int().positive(),
    start_date: z.string().min(10, "Start date is required"),
    end_date: z.string().min(10, "End date is required"),
    monthly_rent: z.coerce.number().min(0),
    deposit_amount: z.coerce.number().min(0).default(0),
    contract_status: z.enum(CONTRACT_STATUSES).default("pending"),
    terms: z.string().trim().optional().nullable()
  })
  .refine((value) => value.end_date >= value.start_date, {
    message: "End date must be after start date",
    path: ["end_date"]
  });

export const contractParamsSchema = {
  params: idParams
};

export const createContractSchema = {
  body: contractBody
};

export const updateContractSchema = {
  params: idParams,
  body: contractBody
};

export const patchContractStatusSchema = {
  params: idParams,
  body: z.object({
    contract_status: z.enum(CONTRACT_STATUSES)
  })
};
