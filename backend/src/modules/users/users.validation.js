import { z } from "zod";
import { ROLES } from "../../config/constants.js";

const idParams = z.object({
  id: z.coerce.number().int().positive()
});

const updateBody = z
  .object({
    full_name: z.string().trim().min(2).optional(),
    username: z.string().trim().min(3).optional(),
    role: z.enum(ROLES).optional(),
    is_active: z.boolean().optional()
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field is required"
  });

export const createUserSchema = {
  body: z.object({
    full_name: z.string().trim().min(2, "Full name is required"),
    username: z.string().trim().min(3, "Username must be at least 3 characters"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    role: z.enum(ROLES),
    is_active: z.boolean().optional().default(true)
  })
};

export const updateUserSchema = {
  params: idParams,
  body: updateBody
};

export const updateUserStatusSchema = {
  params: idParams,
  body: z.object({
    is_active: z.boolean()
  })
};

export const resetPasswordSchema = {
  params: idParams,
  body: z.object({
    new_password: z.string().min(6, "Password must be at least 6 characters")
  })
};
