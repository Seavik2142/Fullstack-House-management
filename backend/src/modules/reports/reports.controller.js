import { sendSuccess } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { chatWithAnalyst } from "./reports.analyst-chat.service.js";
import {
  getContractsExpiringReport,
  getDailyIncomeReport,
  getDashboardSummary,
  getExpertAnalysisReport,
  getMonthlyIncomeReport,
  getOccupancyReport,
  getTenantListReport,
  getUnpaidInvoicesReport,
  getUtilityUsageReport
} from "./reports.service.js";

export const dashboardSummary = asyncHandler(async (_req, res) => {
  const data = await getDashboardSummary();

  return sendSuccess(res, {
    message: "Dashboard summary fetched successfully",
    data
  });
});

export const dailyIncome = asyncHandler(async (req, res) => {
  const data = await getDailyIncomeReport(req.query);

  return sendSuccess(res, {
    message: "Daily income report fetched successfully",
    data
  });
});

export const monthlyIncome = asyncHandler(async (req, res) => {
  const data = await getMonthlyIncomeReport(req.query);

  return sendSuccess(res, {
    message: "Monthly income report fetched successfully",
    data
  });
});

export const unpaidInvoices = asyncHandler(async (req, res) => {
  const data = await getUnpaidInvoicesReport(req.query);

  return sendSuccess(res, {
    message: "Unpaid invoices report fetched successfully",
    data
  });
});

export const occupancy = asyncHandler(async (_req, res) => {
  const data = await getOccupancyReport();

  return sendSuccess(res, {
    message: "Occupancy report fetched successfully",
    data
  });
});

export const contractsExpiring = asyncHandler(async (req, res) => {
  const data = await getContractsExpiringReport(req.query);

  return sendSuccess(res, {
    message: "Contracts expiring report fetched successfully",
    data
  });
});

export const tenantList = asyncHandler(async (_req, res) => {
  const data = await getTenantListReport();

  return sendSuccess(res, {
    message: "Tenant list report fetched successfully",
    data
  });
});

export const utilityUsage = asyncHandler(async (req, res) => {
  const data = await getUtilityUsageReport(req.query);

  return sendSuccess(res, {
    message: "Utility usage report fetched successfully",
    data
  });
});

export const expertAnalysis = asyncHandler(async (req, res) => {
  const data = await getExpertAnalysisReport(req.query);

  return sendSuccess(res, {
    message: "Expert analysis fetched successfully",
    data
  });
});

export const analystChat = asyncHandler(async (req, res) => {
  const data = await chatWithAnalyst(req.body);

  return sendSuccess(res, {
    message: "AI analyst response generated successfully",
    data
  });
});
