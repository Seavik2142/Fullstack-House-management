import { Router } from "express";
import { authorize } from "../../middleware/authMiddleware.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { getRoom, getRooms, postRoom, putRoom, removeRoom } from "./rooms.controller.js";
import { createRoomSchema, roomParamsSchema, updateRoomSchema } from "./rooms.validation.js";

const router = Router();

router.get("/", getRooms);
router.get("/:id", validateRequest(roomParamsSchema), getRoom);
router.post("/", authorize("admin"), validateRequest(createRoomSchema), postRoom);
router.put("/:id", authorize("admin"), validateRequest(updateRoomSchema), putRoom);
router.delete("/:id", authorize("admin"), validateRequest(roomParamsSchema), removeRoom);

export default router;
