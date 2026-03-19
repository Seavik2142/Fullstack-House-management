import { z } from "zod";
import { ROOM_STATUSES } from "../../config/constants.js";

const idParams = z.object({
  id: z.coerce.number().int().positive()
});

const roomBody = z.object({
  room_number: z.string().trim().min(1, "Room number is required"),
  floor: z.coerce.number().int().min(0),
  building_block: z.string().trim().min(1, "Building block is required"),
  room_type: z.string().trim().min(1, "Room type is required"),
  rent_price: z.coerce.number().min(0),
  deposit_amount: z.coerce.number().min(0).default(0),
  status: z.enum(ROOM_STATUSES).optional().default("available"),
  size: z.string().trim().optional().nullable(),
  notes: z.string().trim().optional().nullable()
});

export const roomParamsSchema = {
  params: idParams
};

export const createRoomSchema = {
  body: roomBody
};

export const updateRoomSchema = {
  params: idParams,
  body: roomBody
};
