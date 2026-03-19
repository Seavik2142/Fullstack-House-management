import { Router } from "express";
import { validateRequest } from "../../middleware/validateRequest.js";
import {
  analystChat,
  contractsExpiring,
  dailyIncome,
  dashboardSummary,
  expertAnalysis,
  monthlyIncome,
  occupancy,
  tenantList,
  unpaidInvoices,
  utilityUsage
} from "./reports.controller.js";
import { analystChatSchema } from "./reports.validation.js";

const router = Router();

router.get("/dashboard-summary", dashboardSummary);
router.get("/daily-income", dailyIncome);
router.get("/monthly-income", monthlyIncome);
router.get("/unpaid-invoices", unpaidInvoices);
router.get("/occupancy", occupancy);
router.get("/contracts-expiring", contractsExpiring);
router.get("/tenant-list", tenantList);
router.get("/utility-usage", utilityUsage);
router.get("/expert-analysis", expertAnalysis);
router.post("/analyst-chat", validateRequest(analystChatSchema), analystChat);

export default router;
