import { Router } from "express";
import { authorize } from "../../middleware/authMiddleware.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import {
  getContract,
  getContracts,
  patchContractStatus,
  postContract,
  putContract
} from "./contracts.controller.js";
import {
  contractParamsSchema,
  createContractSchema,
  patchContractStatusSchema,
  updateContractSchema
} from "./contracts.validation.js";

const router = Router();

router.get("/", getContracts);
router.get("/:id", validateRequest(contractParamsSchema), getContract);
router.post("/", authorize("admin"), validateRequest(createContractSchema), postContract);
router.put("/:id", authorize("admin"), validateRequest(updateContractSchema), putContract);
router.patch(
  "/:id/status",
  authorize("admin"),
  validateRequest(patchContractStatusSchema),
  patchContractStatus
);

export default router;
