import { Router } from "express";
import { authorize } from "../../middleware/authMiddleware.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { getUtilities, postUtility, putUtility } from "./utilities.controller.js";
import {
  createUtilitySchema,
  updateUtilitySchema,
  utilityParamsSchema
} from "./utilities.validation.js";

const router = Router();

router.get("/", getUtilities);
router.post("/", authorize("admin", "staff"), validateRequest(createUtilitySchema), postUtility);
router.put("/:id", authorize("admin", "staff"), validateRequest(updateUtilitySchema), putUtility);

export default router;
