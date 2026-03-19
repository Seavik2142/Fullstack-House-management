import { Router } from "express";
import { authorize } from "../../middleware/authMiddleware.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import {
  getInvoice,
  getInvoices,
  patchInvoiceStatus,
  postGenerateMonthlyInvoices,
  postInvoice
} from "./invoices.controller.js";
import {
  createInvoiceSchema,
  generateMonthlyInvoicesSchema,
  invoiceParamsSchema,
  patchInvoiceStatusSchema
} from "./invoices.validation.js";

const router = Router();

router.get("/", getInvoices);
router.get("/:id", validateRequest(invoiceParamsSchema), getInvoice);
router.post("/", authorize("admin", "staff"), validateRequest(createInvoiceSchema), postInvoice);
router.post(
  "/generate-monthly",
  authorize("admin", "staff"),
  validateRequest(generateMonthlyInvoicesSchema),
  postGenerateMonthlyInvoices
);
router.patch(
  "/:id/status",
  authorize("admin", "staff"),
  validateRequest(patchInvoiceStatusSchema),
  patchInvoiceStatus
);

export default router;
