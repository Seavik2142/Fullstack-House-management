import { z } from "zod";

const idParams = z.object({
  id: z.coerce.number().int().positive()
});

const utilityBody = z.object({
  room_id: z.coerce.number().int().positive(),
  billing_month: z.string().min(7, "Billing month is required"),
  previous_water_reading: z.coerce.number().min(0).optional(),
  current_water_reading: z.coerce.number().min(0),
  water_price_per_unit: z.coerce.number().min(0).optional(),
  previous_electricity_reading: z.coerce.number().min(0).optional(),
  current_electricity_reading: z.coerce.number().min(0),
  electricity_price_per_unit: z.coerce.number().min(0).optional()
});

export const utilityParamsSchema = {
  params: idParams
};

export const createUtilitySchema = {
  body: utilityBody
};

export const updateUtilitySchema = {
  params: idParams,
  body: utilityBody
};
