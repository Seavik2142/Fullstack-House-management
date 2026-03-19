import { z } from "zod";
import { GENDERS } from "../../config/constants.js";

const phoneRegex = /^[0-9+\-\s]{8,20}$/;

const idParams = z.object({
  id: z.coerce.number().int().positive()
});

const phoneField = z
  .string()
  .trim()
  .regex(phoneRegex, "Phone format is invalid");

const optionalPhoneField = z.union([phoneField, z.literal(""), z.null()]).optional();

const tenantBody = z.object({
  full_name: z.string().trim().min(2, "Full name is required"),
  gender: z.enum(GENDERS),
  phone: phoneField,
  national_id: z.string().trim().optional().nullable(),
  date_of_birth: z.string().optional().nullable(),
  address: z.string().trim().min(2, "Address is required"),
  emergency_contact_name: z.string().trim().optional().nullable(),
  emergency_contact_phone: optionalPhoneField,
  move_in_date: z.string().min(10, "Move-in date is required"),
  photo_url: z.union([z.string().url(), z.literal(""), z.null()]).optional(),
  notes: z.string().trim().optional().nullable()
});

export const tenantParamsSchema = {
  params: idParams
};

export const createTenantSchema = {
  body: tenantBody
};

export const updateTenantSchema = {
  params: idParams,
  body: tenantBody
};
