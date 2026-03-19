import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAnalystContextSnapshot,
  buildAnalystConversationInput,
  buildAnalystInstructions,
  buildSystemGuide,
  normalizeAnalystRequest
} from "../src/modules/reports/reports.analyst-chat.service.js";

test("buildAnalystContextSnapshot summarizes grounded report data", () => {
  const snapshot = buildAnalystContextSnapshot({
    settings: {
      business_name: "My Rental Co",
      default_currency: "USD",
      contract_expiry_alert_days: 7,
      unpaid_invoice_alert_days: 3
    },
    filters: {
      unpaid_billing_month: "2026-03",
      utility_billing_month: "2026-03",
      contract_days: 30,
      analysis_focus: "collections"
    },
    dashboardSummary: {
      room_stats: { total_rooms: 10, occupied_rooms: 8 },
      invoice_summary: { outstanding_balance: 300 }
    },
    dailyIncome: {
      start_date: "2026-03-01",
      end_date: "2026-03-18",
      rows: [{ payment_date: "2026-03-10", total_amount: "250.00" }]
    },
    monthlyIncome: {
      months: 6,
      rows: [{ month: "2026-03", total_amount: "1200.00" }]
    },
    unpaidInvoices: [
      {
        invoice_number: "INV-9",
        room_number: "A01",
        tenant_name: "Dara",
        balance_due: "220.00",
        due_date: "2026-03-05",
        invoice_status: "unpaid"
      },
      {
        invoice_number: "INV-8",
        room_number: "A02",
        tenant_name: "Sok",
        balance_due: "80.00",
        due_date: "2026-03-07",
        invoice_status: "partial"
      }
    ],
    occupancy: {
      summary: [{ status: "occupied", count: 8 }],
      rows: [
        { room_number: "A03", status: "available", floor: 1, building_block: "A", tenant_name: null },
        { room_number: "A04", status: "maintenance", floor: 1, building_block: "A", tenant_name: null }
      ]
    },
    contractsExpiring: {
      days: 30,
      rows: [{ room_number: "A05", tenant_name: "Rina", end_date: "2026-03-22", days_remaining: "4" }]
    },
    utilityUsage: {
      billing_month: "2026-03-01",
      rows: [
        { room_number: "A01", water_usage: "10", electricity_usage: "55", water_total: "12", electricity_total: "20" }
      ]
    },
    expertAnalysis: {
      focus: "collections",
      scorecard: { health_score: 74 },
      findings: [{ title: "Follow up overdue invoices" }]
    }
  });

  assert.equal(snapshot.business.currency, "USD");
  assert.equal(snapshot.unpaid_invoices.total_balance, 300);
  assert.equal(snapshot.unpaid_invoices.top_open_items[0].invoice_number, "INV-9");
  assert.equal(snapshot.utility_usage.total_amount, 32);
  assert.equal(snapshot.occupancy.rooms_needing_attention.length, 2);
});

test("buildAnalystConversationInput includes history, question, and snapshot", () => {
  const requestProfile = normalizeAnalystRequest({
    provider: "groq",
    analysis_mode: "problem_diagnosis",
    system_area: "reports",
    response_style: "checklist",
    issue_context: "The report looks empty after changing the billing month."
  });
  const systemGuide = buildSystemGuide("reports");
  const input = buildAnalystConversationInput({
    question: "What should staff do first?",
    history: [
      { role: "user", content: "How is the business doing?" },
      { role: "assistant", content: "Collections need work." }
    ],
    requestProfile,
    systemGuide,
    contextSnapshot: {
      business: { name: "My Rental Co", currency: "USD" },
      filters: { analysis_focus: "overall" }
    }
  });

  const instructions = buildAnalystInstructions({
    businessName: "My Rental Co",
    currency: "USD",
    requestProfile
  });

  assert.match(instructions, /My Rental Co/);
  assert.match(instructions, /Problem Diagnosis/);
  assert.match(input, /Conversation so far:/);
  assert.match(input, /Assistant: Collections need work\./);
  assert.match(input, /Current user question:/);
  assert.match(input, /What should staff do first\?/);
  assert.match(input, /"provider": "groq"/);
  assert.match(input, /"selected_title": "Reports"/);
  assert.match(input, /"currency": "USD"/);
});

test("normalizeAnalystRequest applies safe defaults and trims issue context", () => {
  const normalizedRequest = normalizeAnalystRequest({
    provider: "unknown-provider",
    analysis_mode: "system_usage",
    system_area: "users",
    response_style: "detailed",
    issue_context: "  Need help understanding admin-only pages.  "
  });

  assert.equal(normalizedRequest.provider, "auto");
  assert.equal(normalizedRequest.analysis_mode, "system_usage");
  assert.equal(normalizedRequest.system_area, "users");
  assert.equal(normalizedRequest.response_style, "detailed");
  assert.equal(normalizedRequest.issue_context, "Need help understanding admin-only pages.");
});

test("buildSystemGuide returns the selected area and module index", () => {
  const systemGuide = buildSystemGuide("utilities");

  assert.equal(systemGuide.selected_area, "utilities");
  assert.equal(systemGuide.selected_title, "Utilities");
  assert.ok(systemGuide.core_workflows.length > 0);
  assert.ok(systemGuide.module_index.some((module) => module.id === "reports"));
});
