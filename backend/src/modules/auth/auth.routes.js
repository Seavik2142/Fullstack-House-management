import { Router } from "express";
import { authenticate } from "../../middleware/authMiddleware.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { login, me } from "./auth.controller.js";
import { loginSchema } from "./auth.validation.js";

const router = Router();

router.post("/login", validateRequest(loginSchema), login);
router.get("/me", authenticate, me);

export default router;
