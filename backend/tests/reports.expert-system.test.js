import test from "node:test";
import assert from "node:assert/strict";
import { buildExpertAnalysis, normalizeAnalysisFocus } from "../src/modules/reports/reports.expert-system.js";

const buildMetrics = (overrides = {}) => ({
  totalRooms: 20,
  occupiedRooms: 18,
  availableRooms: 2,
  reservedRooms: 0,
  maintenanceRooms: 0,
  openInvoicesCount: 2,
  unpaidInvoicesCount: 1,
  partialInvoicesCount: 1,
  outstandingBalance: 200,
  overdueInvoicesCount: 0,
  overdueBalance: 0,
  maxDaysOverdue: 0,
  selectedMonthBilledTotal: 3000,
  selectedMonthOpenBalance: 200,
  selectedPeriodIncome: 2400,
  activeCollectionDays: 10,
  currentMonthRevenue: 2600,
  previousMonthRevenue: 2200,
  currentUtilityTotal: 480,
  previousUtilityTotal: 450,
  utilityRoomsCovered: 18,
  expiringWithin7Days: 0,
  expiringWithinSelectedDays: 1,
  expiringWithin30Days: 1,
  topOverdueInvoices: [],
  ...overrides
});

const buildFilters = (overrides = {}) => ({
  start_date: "2026-03-01",
  end_date: "2026-03-18",
  billing_month: "2026-03-01",
  contract_days: 30,
  focus: "overall",
  ...overrides
});

test("normalizeAnalysisFocus falls back to overall for unsupported values", () => {
  assert.equal(normalizeAnalysisFocus("collections"), "collections");
  assert.equal(normalizeAnalysisFocus("not-real"), "overall");
  assert.equal(normalizeAnalysisFocus(undefined), "overall");
});

test("buildExpertAnalysis prioritizes collections risks when overdue balances exist", () => {
  const analysis = buildExpertAnalysis({
    metrics: buildMetrics({
      occupiedRooms: 12,
      availableRooms: 6,
      maintenanceRooms: 2,
      openInvoicesCount: 8,
      unpaidInvoicesCount: 5,
      partialInvoicesCount: 3,
      outstandingBalance: 2600,
      overdueInvoicesCount: 4,
      overdueBalance: 1800,
      maxDaysOverdue: 19,
      selectedMonthOpenBalance: 1500,
      selectedPeriodIncome: 900,
      activeCollectionDays: 4,
      currentMonthRevenue: 1100,
      previousMonthRevenue: 2200,
      utilityRoomsCovered: 8,
      expiringWithin7Days: 2,
      expiringWithinSelectedDays: 5,
      expiringWithin30Days: 5,
      topOverdueInvoices: [
        {
          invoice_number: "INV-1003",
          room_number: "A-02",
          tenant_name: "Sok Dara",
          balance_due: 700,
          due_date: "2026-03-01",
          days_overdue: 17
        }
      ]
    }),
    filters: buildFilters({ focus: "collections" })
  });

  assert.equal(analysis.focus, "collections");
  assert.equal(analysis.scorecard.health_status, "critical");
  assert.equal(analysis.findings[0].id, "overdue-invoices");
  assert.equal(analysis.recommendations[0].priority, "high");
  assert.equal(analysis.recommendations[0].id, "follow-up-overdue");
  assert.match(analysis.overview.headline, /Overdue invoices/);
});

test("buildExpertAnalysis highlights positive operations when metrics are healthy", () => {
  const analysis = buildExpertAnalysis({
    metrics: buildMetrics({
      occupiedRooms: 19,
      availableRooms: 1,
      openInvoicesCount: 1,
      unpaidInvoicesCount: 1,
      partialInvoicesCount: 0,
      outstandingBalance: 80,
      selectedMonthOpenBalance: 80,
      overdueInvoicesCount: 0,
      currentMonthRevenue: 3200,
      previousMonthRevenue: 2500,
      utilityRoomsCovered: 19,
      expiringWithin7Days: 0,
      expiringWithinSelectedDays: 0,
      expiringWithin30Days: 0
    }),
    filters: buildFilters({ focus: "occupancy" })
  });

  assert.equal(analysis.scorecard.health_status, "strong");
  assert.ok(analysis.findings.some((finding) => finding.id === "occupancy-strong"));
  assert.ok(analysis.findings.some((finding) => finding.id === "utility-readings-complete"));
  assert.equal(analysis.recommendations[0].priority, "low");
  assert.equal(analysis.recommendations[0].id, "maintain-process");
});
