import { Router } from "express";
import { authorize } from "../../middleware/authMiddleware.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { getPayments, postPayment } from "./payments.controller.js";
import { createPaymentSchema } from "./payments.validation.js";

const router = Router();

router.get("/", getPayments);
router.post("/", authorize("admin", "staff"), validateRequest(createPaymentSchema), postPayment);

export default router;
