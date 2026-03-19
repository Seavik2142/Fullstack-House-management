import { Router } from "express";
import { authorize } from "../../middleware/authMiddleware.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import {
  getTenant,
  getTenants,
  postTenant,
  putTenant,
  removeTenant
} from "./tenants.controller.js";
import {
  createTenantSchema,
  tenantParamsSchema,
  updateTenantSchema
} from "./tenants.validation.js";

const router = Router();

router.get("/", getTenants);
router.get("/:id", validateRequest(tenantParamsSchema), getTenant);
router.post("/", authorize("admin", "staff"), validateRequest(createTenantSchema), postTenant);
router.put("/:id", authorize("admin", "staff"), validateRequest(updateTenantSchema), putTenant);
router.delete("/:id", authorize("admin", "staff"), validateRequest(tenantParamsSchema), removeTenant);

export default router;
