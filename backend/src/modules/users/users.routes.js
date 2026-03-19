import { Router } from "express";
import { validateRequest } from "../../middleware/validateRequest.js";
import {
  getUsers,
  patchResetPassword,
  patchUserStatus,
  postUser,
  putUser
} from "./users.controller.js";
import {
  createUserSchema,
  resetPasswordSchema,
  updateUserSchema,
  updateUserStatusSchema
} from "./users.validation.js";

const router = Router();

router.get("/", getUsers);
router.post("/", validateRequest(createUserSchema), postUser);
router.put("/:id", validateRequest(updateUserSchema), putUser);
router.patch("/:id/status", validateRequest(updateUserStatusSchema), patchUserStatus);
router.patch("/:id/reset-password", validateRequest(resetPasswordSchema), patchResetPassword);

export default router;
