import { Router } from "express";
import { authorize } from "../../middleware/authMiddleware.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { fetchSettings, putSettings } from "./settings.controller.js";
import { updateSettingsSchema } from "./settings.validation.js";

const router = Router();

router.get("/", fetchSettings);
router.put("/", authorize("admin"), validateRequest(updateSettingsSchema), putSettings);

export default router;
