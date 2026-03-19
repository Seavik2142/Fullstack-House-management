import OpenAI from "openai";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/appError.js";
import { getSettings } from "../settings/settings.service.js";
import {
  getContractsExpiringReport,
  getDailyIncomeReport,
  getDashboardSummary,
  getExpertAnalysisReport,
  getMonthlyIncomeReport,
  getOccupancyReport,
  getUnpaidInvoicesReport,
  getUtilityUsageReport
} from "./reports.service.js";

const PROVIDER_VALUES = new Set(["auto", "openai", "groq"]);
const ANALYSIS_MODE_VALUES = new Set([
  "business_analysis",
  "problem_diagnosis",
  "system_usage",
  "executive_summary"
]);
const RESPONSE_STYLE_VALUES = new Set(["concise", "action_plan", "checklist", "detailed"]);
const SYSTEM_AREA_VALUES = new Set([
  "overall",
  "dashboard",
  "rooms",
  "tenants",
  "contracts",
  "utilities",
  "invoices",
  "payments",
  "reports",
  "settings",
  "users"
]);

const aiClients = new Map();

const systemKnowledgeBase = {
  overall: {
    title: "Whole System",
    purpose: "Explain the end-to-end rental workflow and help diagnose issues that cross multiple modules.",
    when_to_use: [
      "Training new staff on the full process",
      "Investigating data mismatches across invoices, payments, and reports",
      "Preparing an executive overview of operations"
    ],
    core_workflows: [
      "Set business profile, alert settings, currency, and receipt details in Settings.",
      "Create rooms, add tenants, and issue contracts before billing activity starts.",
      "Record monthly utility readings before generating or reviewing invoices.",
      "Generate invoices, record payments, and then validate balances in Reports and Dashboard."
    ],
    common_issues: [
      "Reports can look empty when filters point to a month or date range with no records.",
      "Outstanding balances stay high when payments are not recorded against the correct invoice.",
      "Occupancy and contract alerts can look wrong when room status, contracts, or tenant assignments are outdated."
    ]
  },
  dashboard: {
    title: "Dashboard",
    purpose: "Review the latest business snapshot, alerts, unpaid balances, occupancy, and recent activity.",
    when_to_use: [
      "Checking the current health of the property",
      "Finding urgent alerts before deeper analysis",
      "Confirming recent payments and expiring contracts"
    ],
    core_workflows: [
      "Review summary cards for rooms, tenants, invoices, and revenue.",
      "Check alerts for unpaid balances and contracts expiring soon.",
      "Open related modules when a card or list suggests follow-up work."
    ],
    common_issues: [
      "Dashboard totals lag when related payments or invoices were not saved correctly.",
      "Alerts may be missing if contract dates or alert thresholds are not configured."
    ]
  },
  rooms: {
    title: "Rooms",
    purpose: "Manage room inventory, status, pricing, and availability.",
    when_to_use: [
      "Adding a new rentable room",
      "Updating rent, floor, or room status",
      "Checking which rooms are available or under maintenance"
    ],
    core_workflows: [
      "Create or update room details from the Rooms page.",
      "Set the correct room status so occupancy reports stay accurate.",
      "Review room filters when searching by status or location."
    ],
    common_issues: [
      "Occupancy reports become inaccurate when room status is not updated after move-in or move-out.",
      "Rooms may not appear in later workflows if they were never created or were marked inactive by status."
    ]
  },
  tenants: {
    title: "Tenants",
    purpose: "Store tenant identity and contact information for billing and contracts.",
    when_to_use: [
      "Registering a new tenant",
      "Updating phone or emergency details",
      "Checking who is linked to a contract or invoice"
    ],
    core_workflows: [
      "Create the tenant profile before assigning a contract.",
      "Search the tenant list to confirm identity details.",
      "Update the tenant record when contact details change."
    ],
    common_issues: [
      "Invoices and contracts can be hard to trace when tenant data is duplicated or incomplete.",
      "Search results may look wrong if names or phone numbers were entered inconsistently."
    ]
  },
  contracts: {
    title: "Contracts",
    purpose: "Track rental agreements, start and end dates, and contract expiry risk.",
    when_to_use: [
      "Creating a new rental agreement",
      "Checking expiring contracts",
      "Reviewing which tenant is tied to a room"
    ],
    core_workflows: [
      "Create a contract after the tenant and room are ready.",
      "Monitor contract end dates on the Contracts and Reports pages.",
      "Renew, terminate, or replace contracts before the alert window is reached."
    ],
    common_issues: [
      "Expiry alerts may fail if contract dates are missing or the alert days setting is too low.",
      "Billing workflows can break when there is no active contract for a room."
    ]
  },
  utilities: {
    title: "Utilities",
    purpose: "Record monthly water and electricity readings and calculate utility charges.",
    when_to_use: [
      "Entering meter readings for a billing month",
      "Reviewing high-usage rooms",
      "Checking whether every occupied room has a reading"
    ],
    core_workflows: [
      "Choose the billing month and room before entering readings.",
      "Save both water and electricity values so totals can be reported later.",
      "Review the monthly records list to confirm coverage."
    ],
    common_issues: [
      "Utility totals look low when readings are missing for some occupied rooms.",
      "A room can show unexpected totals when the wrong billing month was selected."
    ]
  },
  invoices: {
    title: "Invoices",
    purpose: "Create one-off or monthly invoices and track billing status.",
    when_to_use: [
      "Generating monthly invoices",
      "Reviewing unpaid or partially paid bills",
      "Checking which tenant and room belong to an invoice"
    ],
    core_workflows: [
      "Generate monthly invoices after utility readings and contracts are ready.",
      "Review invoice filters to find unpaid, partial, or cancelled records.",
      "Open invoice details when staff need to validate charges or balances."
    ],
    common_issues: [
      "Invoices may not appear for a room when no active contract exists.",
      "Balances look wrong when payments were not recorded or applied correctly."
    ]
  },
  payments: {
    title: "Payments",
    purpose: "Record tenant payments and reduce invoice balances accurately.",
    when_to_use: [
      "Recording cash, bank transfer, or QR payments",
      "Checking payment history",
      "Resolving invoice balance mismatches"
    ],
    core_workflows: [
      "Open the Payments page and select the correct invoice.",
      "Enter amount, method, and reference details before saving.",
      "Recheck the invoice balance after the payment is posted."
    ],
    common_issues: [
      "Outstanding balances remain open when payment is saved against the wrong invoice.",
      "Payment history can be hard to audit when reference numbers are missing."
    ]
  },
  reports: {
    title: "Reports",
    purpose: "Analyze income, unpaid invoices, occupancy, contracts, utilities, and AI insights.",
    when_to_use: [
      "Reviewing business performance",
      "Monitoring unpaid balances or utility coverage",
      "Using the AI expert system and AI analyst workspace"
    ],
    core_workflows: [
      "Set the report filters first so each section uses the correct date range and billing month.",
      "Review expert analysis for key findings and recommended actions.",
      "Use the AI analyst form to request business analysis, troubleshooting help, or workflow guidance."
    ],
    common_issues: [
      "Sections can look empty when the selected dates or billing months do not match existing records.",
      "AI answers may feel incomplete when the underlying reports have limited data for the chosen filters."
    ]
  },
  settings: {
    title: "Settings",
    purpose: "Configure business identity, alert windows, currency, and billing preferences.",
    when_to_use: [
      "Changing business profile details",
      "Adjusting contract or unpaid alert thresholds",
      "Updating currency, bank details, or receipt footer"
    ],
    core_workflows: [
      "Open Settings to maintain business information used across the system.",
      "Update alert windows so Dashboard and Reports surface the right warnings.",
      "Save billing and localization choices before printing or reviewing invoices."
    ],
    common_issues: [
      "Alerts may not match expectations when threshold settings were never updated.",
      "Printed or financial views can look inconsistent when currency settings are wrong."
    ]
  },
  users: {
    title: "Users",
    purpose: "Manage administrator and staff accounts, permissions, and account status.",
    when_to_use: [
      "Creating a staff login",
      "Disabling inactive accounts",
      "Reviewing role-based access differences"
    ],
    core_workflows: [
      "Create users with the correct role for their responsibilities.",
      "Deactivate accounts that should no longer access the system.",
      "Use admin accounts for user and settings management."
    ],
    common_issues: [
      "Staff may not see some pages because those routes are intentionally restricted by role.",
      "Login confusion often comes from inactive accounts or incorrect credentials."
    ]
  }
};

const analysisModeGuidance = {
  business_analysis: {
    label: "Business Analysis",
    instructions:
      "Focus on financial health, occupancy, overdue balances, utilities, and operational priorities from the live snapshot."
  },
  problem_diagnosis: {
    label: "Problem Diagnosis",
    instructions:
      "Structure the answer around the problem, likely causes, checks to perform, and the safest fix or next action."
  },
  system_usage: {
    label: "System Usage Guide",
    instructions:
      "Explain step-by-step how staff should use the relevant module or workflow inside the system."
  },
  executive_summary: {
    label: "Executive Summary",
    instructions:
      "Summarize the current state for decision-makers using the most important findings, risks, and actions first."
  }
};

const responseStyleGuidance = {
  concise: {
    label: "Concise",
    instructions: "Keep the answer to a short summary and at most four flat bullets."
  },
  action_plan: {
    label: "Action Plan",
    instructions: "Use short sections that emphasize top priorities, next steps, and expected outcomes."
  },
  checklist: {
    label: "Checklist",
    instructions: "Use a numbered checklist with practical verification or action steps."
  },
  detailed: {
    label: "Detailed",
    instructions: "Provide a fuller explanation with clear sections, but keep it easy to scan."
  }
};

const normalizeChoice = (value, allowedValues, fallback) => {
  const normalizedValue = String(value || "").trim().toLowerCase();
  return allowedValues.has(normalizedValue) ? normalizedValue : fallback;
};

const getConfiguredProviderFallback = () =>
  normalizeChoice(env.aiAnalystProvider, new Set(["openai", "groq"]), env.groqApiKey ? "groq" : "openai");

const getProviderRuntimeConfig = (provider) => {
  if (provider === "groq") {
    return {
      provider: "groq",
      label: "Groq",
      apiKey: env.groqApiKey,
      baseURL: env.groqBaseUrl,
      model: env.groqModel,
      reasoningEffort: env.groqReasoningEffort
    };
  }

  return {
    provider: "openai",
    label: "OpenAI",
    apiKey: env.openaiApiKey,
    baseURL: "",
    model: env.openaiModel,
    reasoningEffort: env.openaiReasoningEffort
  };
};

const buildProviderCandidates = (requestedProvider = "auto") => {
  if (requestedProvider !== "auto") {
    return [requestedProvider];
  }

  const preferredProvider = getConfiguredProviderFallback();
  return preferredProvider === "groq" ? ["groq", "openai"] : ["openai", "groq"];
};

const getAIClient = (requestedProvider = "auto") => {
  const normalizedRequestedProvider = normalizeChoice(requestedProvider, PROVIDER_VALUES, "auto");

  for (const provider of buildProviderCandidates(normalizedRequestedProvider)) {
    const config = getProviderRuntimeConfig(provider);

    if (!config.apiKey) {
      continue;
    }

    if (!aiClients.has(provider)) {
      aiClients.set(
        provider,
        new OpenAI({
          apiKey: config.apiKey,
          ...(config.baseURL ? { baseURL: config.baseURL } : {})
        })
      );
    }

    return {
      client: aiClients.get(provider),
      config
    };
  }

  if (normalizedRequestedProvider === "groq") {
    throw new AppError(503, "Groq AI analyst is not configured. Add GROQ_API_KEY to backend/.env.");
  }

  if (normalizedRequestedProvider === "openai") {
    throw new AppError(503, "OpenAI AI analyst is not configured. Add OPENAI_API_KEY to backend/.env.");
  }

  throw new AppError(503, "AI analyst is not configured. Add GROQ_API_KEY or OPENAI_API_KEY to backend/.env.");
};

const toNumber = (value) => Number(value || 0);

const sumBy = (rows, selector) => rows.reduce((sum, row) => sum + selector(row), 0);

const truncateText = (value, maxLength = 1200) => {
  const text = String(value || "").trim();

  if (text.length <= maxLength) {
    return text;
  }

  return `${text.slice(0, maxLength - 3)}...`;
};

export const normalizeAnalystRequest = ({
  provider,
  analysis_mode,
  system_area,
  response_style,
  issue_context
} = {}) => ({
  provider: normalizeChoice(provider, PROVIDER_VALUES, "auto"),
  analysis_mode: normalizeChoice(analysis_mode, ANALYSIS_MODE_VALUES, "business_analysis"),
  system_area: normalizeChoice(system_area, SYSTEM_AREA_VALUES, "overall"),
  response_style: normalizeChoice(response_style, RESPONSE_STYLE_VALUES, "action_plan"),
  issue_context: truncateText(issue_context, 2000)
});

const normalizeHistory = (history = []) =>
  history
    .filter((message) => message?.role && message?.content)
    .slice(-8)
    .map((message) => ({
      role: message.role,
      content: truncateText(message.content, 1200)
    }));

const buildAnalystTranscript = (history = []) => {
  const normalizedHistory = normalizeHistory(history);

  if (normalizedHistory.length === 0) {
    return "No previous conversation.";
  }

  return normalizedHistory
    .map((message) => `${message.role === "assistant" ? "Assistant" : "User"}: ${message.content}`)
    .join("\n\n");
};

export const buildSystemGuide = (systemArea = "overall") => {
  const selectedArea = normalizeChoice(systemArea, SYSTEM_AREA_VALUES, "overall");
  const selectedGuide = systemKnowledgeBase[selectedArea] || systemKnowledgeBase.overall;

  return {
    selected_area: selectedArea,
    selected_title: selectedGuide.title,
    selected_purpose: selectedGuide.purpose,
    when_to_use: selectedGuide.when_to_use,
    core_workflows: selectedGuide.core_workflows,
    common_issues: selectedGuide.common_issues,
    module_index: Object.entries(systemKnowledgeBase)
      .filter(([moduleKey]) => moduleKey !== "overall")
      .map(([moduleKey, moduleGuide]) => ({
        id: moduleKey,
        title: moduleGuide.title,
        purpose: moduleGuide.purpose
      }))
  };
};

export const buildAnalystContextSnapshot = ({
  settings,
  filters,
  dashboardSummary,
  dailyIncome,
  monthlyIncome,
  unpaidInvoices,
  occupancy,
  contractsExpiring,
  utilityUsage,
  expertAnalysis
}) => {
  const topUnpaidInvoices = [...unpaidInvoices]
    .sort((left, right) => toNumber(right.balance_due) - toNumber(left.balance_due))
    .slice(0, 8)
    .map((invoice) => ({
      invoice_number: invoice.invoice_number,
      room_number: invoice.room_number,
      tenant_name: invoice.tenant_name,
      balance_due: toNumber(invoice.balance_due),
      due_date: invoice.due_date,
      status: invoice.invoice_status
    }));

  const attentionRooms = occupancy.rows
    .filter((room) => room.status !== "occupied")
    .slice(0, 10)
    .map((room) => ({
      room_number: room.room_number,
      status: room.status,
      floor: room.floor,
      building_block: room.building_block,
      tenant_name: room.tenant_name || null
    }));

  const topUtilityRooms = [...utilityUsage.rows]
    .map((row) => ({
      room_number: row.room_number,
      water_usage: toNumber(row.water_usage),
      electricity_usage: toNumber(row.electricity_usage),
      total_amount: toNumber(row.water_total) + toNumber(row.electricity_total)
    }))
    .sort((left, right) => right.total_amount - left.total_amount)
    .slice(0, 8);

  return {
    business: {
      name: settings.business_name,
      currency: settings.default_currency,
      contract_expiry_alert_days: settings.contract_expiry_alert_days,
      unpaid_invoice_alert_days: settings.unpaid_invoice_alert_days
    },
    filters: {
      start_date: dailyIncome.start_date,
      end_date: dailyIncome.end_date,
      unpaid_billing_month: filters.unpaid_billing_month || null,
      utility_billing_month: utilityUsage.billing_month,
      contract_days: contractsExpiring.days,
      analysis_focus: expertAnalysis.focus
    },
    dashboard_summary: dashboardSummary,
    expert_analysis: expertAnalysis,
    daily_income: {
      total_amount: sumBy(dailyIncome.rows, (row) => toNumber(row.total_amount)),
      rows: dailyIncome.rows
    },
    monthly_income: {
      months: monthlyIncome.months,
      total_amount: sumBy(monthlyIncome.rows, (row) => toNumber(row.total_amount)),
      rows: monthlyIncome.rows
    },
    unpaid_invoices: {
      count: unpaidInvoices.length,
      total_balance: sumBy(unpaidInvoices, (row) => toNumber(row.balance_due)),
      top_open_items: topUnpaidInvoices
    },
    occupancy: {
      summary: occupancy.summary,
      rooms_needing_attention: attentionRooms
    },
    contracts_expiring: {
      count: contractsExpiring.rows.length,
      rows: contractsExpiring.rows.slice(0, 8).map((contract) => ({
        room_number: contract.room_number,
        tenant_name: contract.tenant_name,
        end_date: contract.end_date,
        days_remaining: toNumber(contract.days_remaining)
      }))
    },
    utility_usage: {
      billing_month: utilityUsage.billing_month,
      total_amount: sumBy(
        utilityUsage.rows,
        (row) => toNumber(row.water_total) + toNumber(row.electricity_total)
      ),
      top_rooms: topUtilityRooms
    }
  };
};

export const buildAnalystInstructions = ({
  businessName,
  currency,
  requestProfile = normalizeAnalystRequest()
}) => {
  const analysisMode = analysisModeGuidance[requestProfile.analysis_mode] || analysisModeGuidance.business_analysis;
  const responseStyle = responseStyleGuidance[requestProfile.response_style] || responseStyleGuidance.action_plan;

  return `
You are an expert business analyst and system advisor for ${businessName || "this rental business"}.
You help staff and managers understand business performance, diagnose workflow problems, and use a room rental management system correctly.

Current request profile:
- Analysis mode: ${analysisMode.label}
- System area: ${requestProfile.system_area}
- Response style: ${responseStyle.label}

Rules:
- Answer only from the provided business snapshot and system guide.
- Use the business snapshot for live operational facts and current numbers.
- Use the system guide for workflow help and product-usage explanations.
- When both live data and workflow guidance are used, make that distinction clear.
- If the snapshot does not contain enough evidence, say exactly what is missing or what staff should verify.
- Never invent payments, invoices, contracts, or product features that are not in the provided context.
- For problem diagnosis, identify likely causes, what to check first, and the safest fix or next step.
- For system usage questions, explain which module to open and the correct step order.
- Match the user's language when possible.
- Use the business currency ${currency || "USD"} when discussing money.
- ${analysisMode.instructions}
- ${responseStyle.instructions}
`.trim();
};

export const buildAnalystConversationInput = ({
  question,
  history,
  requestProfile = normalizeAnalystRequest(),
  systemGuide = buildSystemGuide(requestProfile.system_area),
  contextSnapshot
}) => `
Request profile:
${JSON.stringify(requestProfile, null, 2)}

System guide:
${JSON.stringify(systemGuide, null, 2)}

Business snapshot:
${JSON.stringify(contextSnapshot, null, 2)}

Conversation so far:
${buildAnalystTranscript(history)}

Current user question:
${truncateText(question, 1800)}
`.trim();

export const chatWithAnalyst = async ({
  question,
  history = [],
  filters = {},
  provider = "auto",
  analysis_mode,
  system_area,
  response_style,
  issue_context = ""
}) => {
  const requestProfile = normalizeAnalystRequest({
    provider,
    analysis_mode,
    system_area,
    response_style,
    issue_context
  });

  const { client, config } = getAIClient(requestProfile.provider);

  const [
    settings,
    dashboardSummary,
    dailyIncome,
    monthlyIncome,
    unpaidInvoices,
    occupancy,
    contractsExpiring,
    utilityUsage,
    expertAnalysis
  ] = await Promise.all([
    getSettings(),
    getDashboardSummary(),
    getDailyIncomeReport({
      start_date: filters.start_date,
      end_date: filters.end_date
    }),
    getMonthlyIncomeReport({ months: 6 }),
    getUnpaidInvoicesReport({
      billing_month: filters.unpaid_billing_month || filters.utility_billing_month
    }),
    getOccupancyReport(),
    getContractsExpiringReport({ days: filters.contract_days }),
    getUtilityUsageReport({ billing_month: filters.utility_billing_month }),
    getExpertAnalysisReport({
      start_date: filters.start_date,
      end_date: filters.end_date,
      billing_month: filters.utility_billing_month,
      contract_days: filters.contract_days,
      focus: filters.analysis_focus
    })
  ]);

  const contextSnapshot = buildAnalystContextSnapshot({
    settings,
    filters,
    dashboardSummary,
    dailyIncome,
    monthlyIncome,
    unpaidInvoices,
    occupancy,
    contractsExpiring,
    utilityUsage,
    expertAnalysis
  });

  const systemGuide = buildSystemGuide(requestProfile.system_area);
  const requestPayload = {
    ...requestProfile,
    issue_context: requestProfile.issue_context || "No extra issue context provided."
  };

  try {
    const response = await client.responses.create({
      model: config.model,
      ...(config.reasoningEffort ? { reasoning: { effort: config.reasoningEffort } } : {}),
      instructions: buildAnalystInstructions({
        businessName: settings.business_name,
        currency: settings.default_currency,
        requestProfile
      }),
      input: buildAnalystConversationInput({
        question,
        history,
        requestProfile: requestPayload,
        systemGuide,
        contextSnapshot
      }),
      max_output_tokens: env.aiAnalystMaxOutputTokens
    });

    if (!response.output_text?.trim()) {
      throw new AppError(502, "AI analyst returned an empty response.");
    }

    return {
      reply: response.output_text.trim(),
      provider: config.provider,
      provider_label: config.label,
      model: config.model,
      generated_at: new Date().toISOString(),
      context_snapshot: {
        filters: contextSnapshot.filters,
        request_profile: requestProfile,
        system_guide: {
          selected_area: systemGuide.selected_area,
          selected_title: systemGuide.selected_title
        }
      }
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (error.status === 401) {
      const envKeyName = config.provider === "groq" ? "GROQ_API_KEY" : "OPENAI_API_KEY";
      throw new AppError(502, `${config.label} authentication failed. Check ${envKeyName} in backend/.env.`);
    }

    if (error.status === 429) {
      throw new AppError(429, `${config.label} is rate limited right now. Please try again in a moment.`);
    }

    throw new AppError(502, error.message || "Unable to generate an AI analyst reply right now.");
  }
};
