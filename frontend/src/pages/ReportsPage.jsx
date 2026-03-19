import { useEffect, useState } from "react";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorState from "../components/ui/ErrorState.jsx";
import FormField from "../components/ui/FormField.jsx";
import LoadingState from "../components/ui/LoadingState.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import SelectField from "../components/ui/SelectField.jsx";
import SectionCard from "../components/ui/SectionCard.jsx";
import StatusBadge from "../components/ui/StatusBadge.jsx";
import SummaryStatCard from "../components/ui/SummaryStatCard.jsx";
import TextareaField from "../components/ui/TextareaField.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { reportsService } from "../services/reportsService.js";
import { settingsService } from "../services/settingsService.js";
import { formatCurrency, formatDate, formatDateTime, formatMonth, formatNumber } from "../utils/format.js";
import { t, translateEnum } from "../utils/i18n.js";

const currentMonth = new Date().toISOString().slice(0, 7);
const today = new Date().toISOString().slice(0, 10);

function ReportTable({ columns, rows, emptyTitle, emptyDescription, metaLabelClass }) {
  if (!rows || rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="app-table-shell overflow-hidden rounded-[28px] border border-sand-200 bg-white">
      <div className="overflow-x-auto">
        <table className="app-table min-w-full table-fixed divide-y divide-sand-200">
          <thead className="bg-sand-50/80">
            <tr>
              {columns.map((column) => (
                <th key={column.header} className={`px-5 py-4 text-left ${metaLabelClass}`}>
                  <span className="block truncate" title={column.header}>
                    {column.header}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-200">
            {rows.map((row, rowIndex) => (
              <tr
                key={row.id || row.invoice_number || row.room_number || row.month || row.payment_date || rowIndex}
                className="app-table-row align-top transition hover:bg-sand-50/60"
              >
                {columns.map((column) => (
                  <td
                    key={column.header}
                    className={column.cellClassName || "px-5 py-4 text-sm text-ink-700"}
                  >
                    {column.render ? column.render(row) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function formatSignedPercent(value, language) {
  if (value == null) {
    return "-";
  }

  const numericValue = Number(value || 0);
  const sign = numericValue > 0 ? "+" : "";

  return `${sign}${formatNumber(numericValue, language)}%`;
}

function formatInsightMetric(value, format, currency, language) {
  if (value == null) {
    return "-";
  }

  if (format === "currency") {
    return formatCurrency(value, currency, language);
  }

  if (format === "percent") {
    return `${formatNumber(value, language)}%`;
  }

  if (format === "signed_percent") {
    return formatSignedPercent(value, language);
  }

  return formatNumber(value, language);
}

function ToneChip({ className, children }) {
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] ${className}`}>
      {children}
    </span>
  );
}

function createAnalystWelcomeMessage(language) {
  return {
    id: "welcome",
    role: "assistant",
    content: t(language, {
      en: "Use the expert request form to ask for business analysis, problem diagnosis, or step-by-step help using any part of the room rental system."
    })
  };
}

function createAnalystFormDefaults() {
  return {
    provider: "auto",
    analysis_mode: "business_analysis",
    system_area: "overall",
    response_style: "action_plan",
    issue_context: "",
    question: ""
  };
}

export default function ReportsPage() {
  const { language } = useLanguage();
  const [currency, setCurrency] = useState("USD");
  const [filters, setFilters] = useState({
    start_date: today,
    end_date: today,
    unpaid_billing_month: currentMonth,
    utility_billing_month: currentMonth,
    contract_days: 30,
    analysis_focus: "overall"
  });
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [error, setError] = useState("");
  const [analystMessages, setAnalystMessages] = useState([createAnalystWelcomeMessage("en")]);
  const [analystForm, setAnalystForm] = useState(createAnalystFormDefaults());
  const [analystLoading, setAnalystLoading] = useState(false);
  const [analystError, setAnalystError] = useState("");

  const metaLabelClass =
    language === "km"
      ? "text-sm font-semibold text-ink-500"
      : "text-xs font-semibold uppercase tracking-[0.18em] text-ink-500";

  const analysisFocusOptions = [
    { value: "overall", label: t(language, { en: "Overall", km: "ទូទៅ" }) },
    { value: "collections", label: t(language, { en: "Collections", km: "ការប្រមូលប្រាក់" }) },
    { value: "occupancy", label: t(language, { en: "Occupancy", km: "ការកាន់កាប់បន្ទប់" }) },
    { value: "revenue", label: t(language, { en: "Revenue", km: "ចំណូល" }) },
    { value: "utilities", label: t(language, { en: "Utilities", km: "ទឹក និង ភ្លើង" }) },
    { value: "contracts", label: t(language, { en: "Contracts", km: "កិច្ចសន្យា" }) }
  ];

  const analystProviderOptions = [
    { value: "auto", label: t(language, { en: "Auto", km: "ស្វ័យប្រវត្តិ" }) },
    { value: "groq", label: "Groq" },
    { value: "openai", label: "OpenAI" }
  ];

  const analystModeOptions = [
    { value: "business_analysis", label: t(language, { en: "Business Analysis", km: "វិភាគអាជីវកម្ម" }) },
    { value: "problem_diagnosis", label: t(language, { en: "Problem Diagnosis", km: "វិភាគបញ្ហា" }) },
    { value: "system_usage", label: t(language, { en: "System Usage Guide", km: "ណែនាំការប្រើប្រាស់ប្រព័ន្ធ" }) },
    { value: "executive_summary", label: t(language, { en: "Executive Summary", km: "សង្ខេបសម្រាប់អ្នកគ្រប់គ្រង" }) }
  ];

  const analystSystemAreaOptions = [
    { value: "overall", label: t(language, { en: "Whole System", km: "ប្រព័ន្ធទាំងមូល" }) },
    { value: "dashboard", label: t(language, { en: "Dashboard", km: "ផ្ទាំងគ្រប់គ្រង" }) },
    { value: "rooms", label: t(language, { en: "Rooms", km: "បន្ទប់" }) },
    { value: "tenants", label: t(language, { en: "Tenants", km: "អ្នកជួល" }) },
    { value: "contracts", label: t(language, { en: "Contracts", km: "កិច្ចសន្យា" }) },
    { value: "utilities", label: t(language, { en: "Utilities", km: "ទឹក និង ភ្លើង" }) },
    { value: "invoices", label: t(language, { en: "Invoices", km: "វិក្កយបត្រ" }) },
    { value: "payments", label: t(language, { en: "Payments", km: "ការទូទាត់" }) },
    { value: "reports", label: t(language, { en: "Reports", km: "របាយការណ៍" }) },
    { value: "settings", label: t(language, { en: "Settings", km: "ការកំណត់" }) },
    { value: "users", label: t(language, { en: "Users", km: "អ្នកប្រើប្រាស់" }) }
  ];

  const analystResponseStyleOptions = [
    { value: "action_plan", label: t(language, { en: "Action Plan", km: "ផែនការសកម្មភាព" }) },
    { value: "checklist", label: t(language, { en: "Checklist", km: "បញ្ជីត្រួតពិនិត្យ" }) },
    { value: "concise", label: t(language, { en: "Concise", km: "ខ្លីច្បាស់" }) },
    { value: "detailed", label: t(language, { en: "Detailed", km: "លម្អិត" }) }
  ];

  const loadReports = async ({ preserveView = false } = {}) => {
    if (!preserveView) {
      setLoading(true);
    }

    setError("");

    try {
      const [settingsData, dailyIncome, monthlyIncome, unpaidInvoices, occupancy, contractsExpiring, tenantList, utilityUsage, expertAnalysis] =
        await Promise.all([
          settingsService.getSettings(),
          reportsService.dailyIncome({
            start_date: filters.start_date,
            end_date: filters.end_date
          }),
          reportsService.monthlyIncome({ months: 6 }),
          reportsService.unpaidInvoices({ billing_month: filters.unpaid_billing_month }),
          reportsService.occupancy(),
          reportsService.contractsExpiring({ days: filters.contract_days }),
          reportsService.tenantList(),
          reportsService.utilityUsage({ billing_month: filters.utility_billing_month }),
          reportsService.expertAnalysis({
            start_date: filters.start_date,
            end_date: filters.end_date,
            billing_month: filters.utility_billing_month,
            contract_days: filters.contract_days,
            focus: filters.analysis_focus
          })
        ]);

      setCurrency(settingsData.default_currency);
      setReports({
        dailyIncome,
        monthlyIncome,
        unpaidInvoices,
        occupancy,
        contractsExpiring,
        tenantList,
        utilityUsage,
        expertAnalysis
      });
      setLoadedOnce(true);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, { en: "Unable to load reports", km: "មិនអាចទាញរបាយការណ៍បានទេ" })
      );
    } finally {
      if (!preserveView) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadReports({ preserveView: loadedOnce });
  }, [
    filters.start_date,
    filters.end_date,
    filters.unpaid_billing_month,
    filters.utility_billing_month,
    filters.contract_days,
    filters.analysis_focus
  ]);

  useEffect(() => {
    setAnalystMessages([createAnalystWelcomeMessage(language)]);
    setAnalystForm((current) => ({
      ...current,
      issue_context: "",
      question: ""
    }));
    setAnalystError("");
  }, [
    language,
    filters.start_date,
    filters.end_date,
    filters.unpaid_billing_month,
    filters.utility_billing_month,
    filters.contract_days,
    filters.analysis_focus
  ]);

  if (loading) {
    return <LoadingState label={t(language, { en: "Loading reports...", km: "កំពុងផ្ទុករបាយការណ៍..." })} />;
  }

  if (error && !loadedOnce) {
    return <ErrorState message={error} onRetry={loadReports} />;
  }

  const dailyIncomeRows = reports?.dailyIncome?.rows || [];
  const monthlyIncomeRows = reports?.monthlyIncome?.rows || [];
  const unpaidInvoicesRows = reports?.unpaidInvoices || [];
  const occupancySummary = reports?.occupancy?.summary || [];
  const contractsExpiringRows = reports?.contractsExpiring?.rows || [];
  const tenantListRows = reports?.tenantList || [];
  const utilityUsageRows = reports?.utilityUsage?.rows || [];
  const expertAnalysis = reports?.expertAnalysis;
  const expertScorecard = expertAnalysis?.scorecard || {};
  const expertFindings = expertAnalysis?.findings || [];
  const expertRecommendations = expertAnalysis?.recommendations || [];
  const selectedFocusLabel =
    analysisFocusOptions.find((option) => option.value === expertAnalysis?.focus)?.label ||
    analysisFocusOptions[0].label;
  const selectedFilterFocusLabel =
    analysisFocusOptions.find((option) => option.value === filters.analysis_focus)?.label ||
    analysisFocusOptions[0].label;
  const selectedAnalystProviderLabel =
    analystProviderOptions.find((option) => option.value === analystForm.provider)?.label ||
    analystProviderOptions[0].label;
  const selectedAnalystModeLabel =
    analystModeOptions.find((option) => option.value === analystForm.analysis_mode)?.label ||
    analystModeOptions[0].label;
  const selectedAnalystSystemAreaLabel =
    analystSystemAreaOptions.find((option) => option.value === analystForm.system_area)?.label ||
    analystSystemAreaOptions[0].label;
  const selectedAnalystResponseStyleLabel =
    analystResponseStyleOptions.find((option) => option.value === analystForm.response_style)?.label ||
    analystResponseStyleOptions[0].label;

  const dailyIncomeTotal = dailyIncomeRows.reduce((sum, row) => sum + Number(row.total_amount || 0), 0);
  const monthlyIncomeTotal = monthlyIncomeRows.reduce((sum, row) => sum + Number(row.total_amount || 0), 0);
  const unpaidBalanceTotal = unpaidInvoicesRows.reduce((sum, row) => sum + Number(row.balance_due || 0), 0);
  const utilityTotal = utilityUsageRows.reduce(
    (sum, row) => sum + Number(row.water_total || 0) + Number(row.electricity_total || 0),
    0
  );

  const analysisStatusLabels = {
    strong: t(language, { en: "Strong", km: "ល្អ" }),
    stable: t(language, { en: "Stable", km: "មានស្ថេរភាព" }),
    watch: t(language, { en: "Watch", km: "ត្រូវតាមដាន" }),
    critical: t(language, { en: "Critical", km: "បន្ទាន់" })
  };

  const severityLabels = {
    critical: t(language, { en: "Critical", km: "បន្ទាន់" }),
    warning: t(language, { en: "Warning", km: "ព្រមាន" }),
    positive: t(language, { en: "Positive", km: "វិជ្ជមាន" }),
    info: t(language, { en: "Info", km: "ព័ត៌មាន" })
  };

  const priorityLabels = {
    high: t(language, { en: "High", km: "ខ្ពស់" }),
    medium: t(language, { en: "Medium", km: "មធ្យម" }),
    low: t(language, { en: "Low", km: "ទាប" })
  };

  const getAnalysisStatusTone = (status) => {
    if (status === "strong") {
      return "bg-emerald-100 text-emerald-800";
    }

    if (status === "stable") {
      return "bg-sky-100 text-sky-800";
    }

    if (status === "watch") {
      return "bg-amber-100 text-amber-800";
    }

    return "bg-rose-100 text-rose-800";
  };

  const getSeverityTone = (severity) => {
    if (severity === "critical") {
      return "bg-rose-100 text-rose-800";
    }

    if (severity === "warning") {
      return "bg-amber-100 text-amber-800";
    }

    if (severity === "positive") {
      return "bg-emerald-100 text-emerald-800";
    }

    return "bg-sky-100 text-sky-800";
  };

  const getPriorityTone = (priority) => {
    if (priority === "high") {
      return "bg-rose-100 text-rose-800";
    }

    if (priority === "medium") {
      return "bg-amber-100 text-amber-800";
    }

    return "bg-emerald-100 text-emerald-800";
  };

  const analystRequestTemplates = [
    {
      id: "business-health",
      label: t(language, { en: "Business health" }),
      values: {
        analysis_mode: "business_analysis",
        system_area: "overall",
        response_style: "action_plan",
        issue_context: "",
        question: t(language, {
          en: "Review the current business health and tell me the top three priorities for management."
        })
      }
    },
    {
      id: "report-problem",
      label: t(language, { en: "Reports problem" }),
      values: {
        analysis_mode: "problem_diagnosis",
        system_area: "reports",
        response_style: "checklist",
        issue_context: t(language, {
          en: "Some reports, totals, or AI summaries look empty or inconsistent."
        }),
        question: t(language, {
          en: "What should staff check first when the reports page looks wrong or incomplete?"
        })
      }
    },
    {
      id: "billing-workflow",
      label: t(language, { en: "Billing workflow" }),
      values: {
        analysis_mode: "system_usage",
        system_area: "invoices",
        response_style: "checklist",
        issue_context: "",
        question: t(language, {
          en: "Explain the correct monthly billing workflow from utility readings to invoice generation and payment recording."
        })
      }
    },
    {
      id: "executive-brief",
      label: t(language, { en: "Executive brief" }),
      values: {
        analysis_mode: "executive_summary",
        system_area: "overall",
        response_style: "detailed",
        issue_context: "",
        question: t(language, {
          en: "Create a management summary of the current situation, major risks, and recommended actions."
        })
      }
    }
  ];

  const updateAnalystFormField = (field, value) => {
    setAnalystForm((current) => ({
      ...current,
      [field]: value
    }));
  };

  const applyAnalystTemplate = (templateValues) => {
    setAnalystForm((current) => ({
      ...current,
      ...templateValues
    }));
    setAnalystError("");
  };

  const handleAnalystReset = () => {
    setAnalystForm((current) => ({
      ...createAnalystFormDefaults(),
      provider: current.provider
    }));
    setAnalystError("");
  };

  const handleAnalystSubmit = async (event) => {
    event.preventDefault();

    const nextQuestion = String(analystForm.question || "").trim();
    const nextIssueContext = String(analystForm.issue_context || "").trim();

    if (!nextQuestion || analystLoading) {
      return;
    }

    const submittedProviderLabel =
      analystProviderOptions.find((option) => option.value === analystForm.provider)?.label ||
      analystProviderOptions[0].label;
    const submittedModeLabel =
      analystModeOptions.find((option) => option.value === analystForm.analysis_mode)?.label ||
      analystModeOptions[0].label;
    const submittedSystemAreaLabel =
      analystSystemAreaOptions.find((option) => option.value === analystForm.system_area)?.label ||
      analystSystemAreaOptions[0].label;
    const submittedResponseStyleLabel =
      analystResponseStyleOptions.find((option) => option.value === analystForm.response_style)?.label ||
      analystResponseStyleOptions[0].label;

    const userMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: nextQuestion,
      meta: {
        provider: submittedProviderLabel,
        analysis_mode: submittedModeLabel,
        system_area: submittedSystemAreaLabel,
        response_style: submittedResponseStyleLabel,
        issue_context: nextIssueContext
      }
    };

    const history = analystMessages
      .filter((message) => message.id !== "welcome")
      .map((message) => ({
        role: message.role,
        content: message.content
      }));

    setAnalystMessages((current) => [...current, userMessage]);
    setAnalystForm((current) => ({
      ...current,
      question: ""
    }));
    setAnalystError("");
    setAnalystLoading(true);

    try {
      const response = await reportsService.analystChat({
        provider: analystForm.provider,
        analysis_mode: analystForm.analysis_mode,
        system_area: analystForm.system_area,
        response_style: analystForm.response_style,
        issue_context: nextIssueContext,
        question: nextQuestion,
        history: [...history, { role: userMessage.role, content: userMessage.content }],
        filters: {
          start_date: filters.start_date,
          end_date: filters.end_date,
          unpaid_billing_month: filters.unpaid_billing_month,
          utility_billing_month: filters.utility_billing_month,
          contract_days: filters.contract_days,
          analysis_focus: filters.analysis_focus
        }
      });

      setAnalystMessages((current) => [
        ...current,
        {
          id: `assistant-${response.generated_at || Date.now()}`,
          role: "assistant",
          content: response.reply,
          meta: {
            provider: response.provider_label || response.provider,
            model: response.model,
            analysis_mode: submittedModeLabel,
            system_area: submittedSystemAreaLabel,
            response_style: submittedResponseStyleLabel,
            generated_at: response.generated_at
          }
        }
      ]);
    } catch (requestError) {
      setAnalystError(
        requestError.response?.data?.message ||
          t(language, {
            en: "Unable to get an AI analyst reply right now."
          })
      );
    } finally {
      setAnalystLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(language, { en: "Reports", km: "របាយការណ៍" })}
        subtitle={t(language, {
          en: "Review income, occupancy, unpaid invoices, contract alerts, tenant data, and utility usage in one place.",
          km: "ពិនិត្យចំណូល ស្ថានភាពបន្ទប់ វិក្កយបត្រមិនទាន់បង់ ការជូនដំណឹងកិច្ចសន្យា ទិន្នន័យអ្នកជួល និងការប្រើប្រាស់ទឹកភ្លើងនៅកន្លែងតែមួយ។"
        })}
        actions={[
          <button
            key="export-placeholder"
            type="button"
            className="rounded-2xl border border-ink-200 px-4 py-3 text-sm font-medium leading-tight text-ink-500 transition hover:bg-sand-50"
          >
            {t(language, { en: "Export Placeholder", km: "ប៊ូតុង Export" })}
          </button>
        ]}
      />

      {error ? <div className="app-flash-error rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryStatCard
          label={t(language, { en: "Range Income", km: "ចំណូលក្នុងកាលបរិច្ឆេទនេះ" })}
          value={formatCurrency(dailyIncomeTotal, currency, language)}
          hint={t(language, { en: "From the selected start and end date", km: "គណនាតាមថ្ងៃចាប់ផ្តើម និងថ្ងៃបញ្ចប់ដែលបានជ្រើស" })}
        />
        <SummaryStatCard
          label={t(language, { en: "6-Month Income", km: "ចំណូល 6 ខែ" })}
          value={formatCurrency(monthlyIncomeTotal, currency, language)}
          hint={t(language, { en: "Recent monthly collection trend", km: "ទិសដៅប្រមូលប្រាក់ប្រចាំខែថ្មីៗ" })}
          tone="bg-emerald-50"
        />
        <SummaryStatCard
          label={t(language, { en: "Unpaid Balance", km: "សមតុល្យមិនទាន់បង់" })}
          value={formatCurrency(unpaidBalanceTotal, currency, language)}
          hint={t(language, { en: "Open balances from filtered invoices", km: "សមតុល្យនៅសល់ពីវិក្កយបត្រដែលបានតម្រង" })}
          tone="bg-amber-50"
        />
        <SummaryStatCard
          label={t(language, { en: "Utility Total", km: "សរុបទឹកភ្លើង" })}
          value={formatCurrency(utilityTotal, currency, language)}
          hint={t(language, { en: "For the selected utility month", km: "សម្រាប់ខែទឹកភ្លើងដែលបានជ្រើស" })}
          tone="bg-sky-50"
        />
      </div>

      <SectionCard
        title={t(language, { en: "Filters", km: "តម្រង" })}
        subtitle={t(language, {
          en: "Adjust the reporting period, overdue month, utility month, and contract alert window.",
          km: "កំណត់រយៈពេលរបាយការណ៍ ខែវិក្កយបត្រមិនទាន់បង់ ខែទឹកភ្លើង និងចំនួនថ្ងៃជូនដំណឹងកិច្ចសន្យា។"
        })}
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
          <FormField
            label={t(language, { en: "Start Date", km: "ថ្ងៃចាប់ផ្តើម" })}
            name="start_date"
            type="date"
            value={filters.start_date}
            onChange={(event) => setFilters((current) => ({ ...current, start_date: event.target.value }))}
          />
          <FormField
            label={t(language, { en: "End Date", km: "ថ្ងៃបញ្ចប់" })}
            name="end_date"
            type="date"
            value={filters.end_date}
            onChange={(event) => setFilters((current) => ({ ...current, end_date: event.target.value }))}
          />
          <FormField
            label={t(language, { en: "Unpaid Billing Month", km: "ខែវិក្កយបត្រមិនទាន់បង់" })}
            name="unpaid_billing_month"
            type="month"
            value={filters.unpaid_billing_month}
            onChange={(event) => setFilters((current) => ({ ...current, unpaid_billing_month: event.target.value }))}
          />
          <FormField
            label={t(language, { en: "Utility Month", km: "ខែទឹកភ្លើង" })}
            name="utility_billing_month"
            type="month"
            value={filters.utility_billing_month}
            onChange={(event) => setFilters((current) => ({ ...current, utility_billing_month: event.target.value }))}
          />
          <FormField
            label={t(language, { en: "Contract Days", km: "ចំនួនថ្ងៃកិច្ចសន្យា" })}
            name="contract_days"
            type="number"
            value={filters.contract_days}
            onChange={(event) => setFilters((current) => ({ ...current, contract_days: event.target.value }))}
          />
          <SelectField
            label={t(language, { en: "AI Focus", km: "ផ្តោតការវិភាគ AI" })}
            name="analysis_focus"
            value={filters.analysis_focus}
            onChange={(event) => setFilters((current) => ({ ...current, analysis_focus: event.target.value }))}
            options={analysisFocusOptions}
          />
        </div>
      </SectionCard>

      <SectionCard
        title={t(language, { en: "AI Expert System" })}
        subtitle={t(language, {
          en: "Automated business analysis of collections, occupancy, utilities, and contract risk using your live report data."
        })}
      >
        {expertAnalysis ? (
          <div className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
            <div className="space-y-4">
              <div className="rounded-[32px] border border-sand-200 bg-gradient-to-br from-brand-50 via-white to-sky-50 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className={metaLabelClass}>
                      {t(language, { en: "Focus" })}: {selectedFocusLabel}
                    </p>
                    <h3 className="mt-3 text-2xl font-semibold leading-tight text-ink-900">
                      {expertAnalysis.overview?.headline || t(language, { en: "Expert analysis ready" })}
                    </h3>
                  </div>
                  <ToneChip className={getAnalysisStatusTone(expertScorecard.health_status)}>
                    {analysisStatusLabels[expertScorecard.health_status] || expertScorecard.health_status}
                  </ToneChip>
                </div>

                <p className="mt-3 text-sm leading-7 text-ink-600">{expertAnalysis.overview?.summary}</p>

                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-white/70 bg-white/85 px-4 py-4 shadow-panel">
                    <p className={metaLabelClass}>{t(language, { en: "Health Score" })}</p>
                    <p className="mt-2 text-3xl font-semibold text-ink-900">
                      {formatNumber(expertScorecard.health_score, language)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/70 bg-white/85 px-4 py-4 shadow-panel">
                    <p className={metaLabelClass}>{t(language, { en: "Outstanding Balance" })}</p>
                    <p className="mt-2 text-3xl font-semibold text-ink-900">
                      {formatCurrency(expertScorecard.outstanding_balance, currency, language)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/70 bg-white/85 px-4 py-4 shadow-panel">
                    <p className={metaLabelClass}>{t(language, { en: "Expiring Contracts" })}</p>
                    <p className="mt-2 text-3xl font-semibold text-ink-900">
                      {formatNumber(expertScorecard.contracts_expiring_count, language)}
                    </p>
                  </div>
                </div>

                <p className="mt-5 text-xs font-medium uppercase tracking-[0.16em] text-ink-500">
                  {t(language, { en: "Generated" })}: {formatDateTime(expertAnalysis.generated_at, language)}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <SummaryStatCard
                  label={t(language, { en: "Occupancy Rate" })}
                  value={`${formatNumber(expertScorecard.occupancy_rate, language)}%`}
                  hint={t(language, { en: "Current rooms occupied across the property" })}
                  tone={Number(expertScorecard.occupancy_rate || 0) >= 85 ? "bg-emerald-50" : "bg-amber-50"}
                />
                <SummaryStatCard
                  label={t(language, { en: "Collection Rate" })}
                  value={
                    expertScorecard.collection_rate == null
                      ? "-"
                      : `${formatNumber(expertScorecard.collection_rate, language)}%`
                  }
                  hint={t(language, { en: "Collected share of the selected billing month" })}
                  tone={Number(expertScorecard.collection_rate || 0) >= 90 ? "bg-emerald-50" : "bg-amber-50"}
                />
                <SummaryStatCard
                  label={t(language, { en: "Revenue Trend" })}
                  value={formatSignedPercent(expertScorecard.revenue_change_pct, language)}
                  hint={t(language, { en: "Current month compared with last month" })}
                  tone={Number(expertScorecard.revenue_change_pct || 0) >= 0 ? "bg-sky-50" : "bg-amber-50"}
                />
                <SummaryStatCard
                  label={t(language, { en: "Utility Coverage" })}
                  value={
                    expertScorecard.utility_coverage_rate == null
                      ? "-"
                      : `${formatNumber(expertScorecard.utility_coverage_rate, language)}%`
                  }
                  hint={t(language, { en: "Occupied rooms with utility readings recorded" })}
                  tone={Number(expertScorecard.utility_coverage_rate || 0) >= 100 ? "bg-emerald-50" : "bg-sky-50"}
                />
              </div>
            </div>

            <div className="space-y-6">
              <div className="rounded-[28px] border border-sand-200 bg-white p-5">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-xl font-semibold leading-tight text-ink-900">
                      {t(language, { en: "Key Findings" })}
                    </h3>
                    <p className="mt-1 text-sm leading-7 text-ink-500">
                      {t(language, { en: "What the expert system is seeing right now." })}
                    </p>
                  </div>
                  <ToneChip className="bg-ink-100 text-ink-600">
                    {formatNumber(expertFindings.length, language)} {t(language, { en: "insights" })}
                  </ToneChip>
                </div>

                <div className="space-y-3">
                  {expertFindings.map((finding) => (
                    <article key={finding.id} className="rounded-[24px] border border-sand-200 bg-sand-50/70 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <h4 className="text-base font-semibold leading-7 text-ink-900">{finding.title}</h4>
                        <ToneChip className={getSeverityTone(finding.severity)}>
                          {severityLabels[finding.severity] || finding.severity}
                        </ToneChip>
                      </div>
                      <p className="mt-2 text-sm leading-7 text-ink-600">{finding.message}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                        <span className="font-medium text-ink-500">{finding.stat_label}</span>
                        <span className="font-semibold text-ink-900">
                          {formatInsightMetric(finding.stat_value, finding.stat_format, currency, language)}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              </div>

              <div className="rounded-[28px] border border-sand-200 bg-white p-5">
                <div className="mb-4 min-w-0">
                  <h3 className="text-xl font-semibold leading-tight text-ink-900">
                    {t(language, { en: "Recommended Actions" })}
                  </h3>
                  <p className="mt-1 text-sm leading-7 text-ink-500">
                    {t(language, { en: "Priority actions suggested by the expert system." })}
                  </p>
                </div>

                <div className="space-y-3">
                  {expertRecommendations.map((recommendation, index) => (
                    <article
                      key={recommendation.id}
                      className="rounded-[24px] border border-sand-200 bg-white px-4 py-4 shadow-panel"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <h4 className="text-base font-semibold leading-7 text-ink-900">
                          {index + 1}. {recommendation.title}
                        </h4>
                        <ToneChip className={getPriorityTone(recommendation.priority)}>
                          {priorityLabels[recommendation.priority] || recommendation.priority}
                        </ToneChip>
                      </div>
                      <p className="mt-2 text-sm leading-7 text-ink-600">{recommendation.action}</p>
                      <p className="mt-3 text-sm leading-7 text-ink-500">
                        <span className="font-semibold text-ink-700">{t(language, { en: "Impact" })}: </span>
                        {recommendation.impact}
                      </p>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <EmptyState
            title={t(language, { en: "No expert analysis available" })}
            description={t(language, {
              en: "Refresh the reports page after data is loaded to generate the AI analyst summary."
            })}
          />
        )}
      </SectionCard>

      <SectionCard
        title={t(language, { en: "AI Analyst Workspace" })}
        subtitle={t(language, {
          en: "Use a dedicated expert form to request business analysis, troubleshoot system problems, or learn the correct workflow for any module."
        })}
      >
        <div className="grid gap-6 xl:grid-cols-[1.02fr_0.98fr]">
          <div className="rounded-[28px] border border-sand-200 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-xl font-semibold leading-tight text-ink-900">
                  {t(language, { en: "Analyst Conversation" })}
                </h3>
                <p className="mt-1 text-sm leading-7 text-ink-500">
                  {t(language, {
                    en: "Answers are grounded in the loaded reports plus the built-in workflow guide for this system."
                  })}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <ToneChip className="bg-sky-100 text-sky-800">{selectedFilterFocusLabel}</ToneChip>
                <ToneChip className="bg-brand-50 text-brand-700">{selectedAnalystModeLabel}</ToneChip>
              </div>
            </div>

            <div className="mt-5 max-h-[860px] space-y-3 overflow-y-auto pr-1">
              {analystMessages.map((message) => (
                <article
                  key={message.id}
                  className={`rounded-[24px] border px-4 py-4 ${
                    message.role === "assistant"
                      ? "border-sand-200 bg-sand-50/80"
                      : "border-brand-100 bg-brand-50/80"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className={metaLabelClass}>
                      {message.role === "assistant"
                        ? t(language, { en: "AI Analyst" })
                        : t(language, { en: "Expert Request" })}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {message.meta?.provider ? (
                        <ToneChip className="bg-white/90 text-ink-600">{message.meta.provider}</ToneChip>
                      ) : null}
                      {message.meta?.model ? (
                        <ToneChip className="bg-white/90 text-ink-600">{message.meta.model}</ToneChip>
                      ) : null}
                    </div>
                  </div>

                  <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-ink-700">{message.content}</p>

                  {message.meta?.issue_context ? (
                    <div className="mt-3 rounded-2xl bg-white/80 px-3 py-3 text-sm leading-7 text-ink-600">
                      <span className="font-semibold text-ink-700">{t(language, { en: "Issue context" })}: </span>
                      {message.meta.issue_context}
                    </div>
                  ) : null}

                  <div className="mt-3 flex flex-wrap gap-2">
                    {message.meta?.analysis_mode ? (
                      <ToneChip className="bg-white/90 text-ink-600">{message.meta.analysis_mode}</ToneChip>
                    ) : null}
                    {message.meta?.system_area ? (
                      <ToneChip className="bg-white/90 text-ink-600">{message.meta.system_area}</ToneChip>
                    ) : null}
                    {message.meta?.response_style ? (
                      <ToneChip className="bg-white/90 text-ink-600">{message.meta.response_style}</ToneChip>
                    ) : null}
                  </div>

                  {message.meta?.generated_at ? (
                    <p className="mt-3 text-xs font-medium uppercase tracking-[0.16em] text-ink-500">
                      {formatDateTime(message.meta.generated_at, language)}
                    </p>
                  ) : null}
                </article>
              ))}

              {analystLoading ? (
                <div className="rounded-[24px] border border-sand-200 bg-sand-50/80 px-4 py-4">
                  <p className={metaLabelClass}>{t(language, { en: "AI Analyst" })}</p>
                  <p className="mt-2 text-sm leading-7 text-ink-600">
                    {t(language, {
                      en: "Reviewing report data, matching the workflow guide, and preparing the best response..."
                    })}
                  </p>
                </div>
              ) : null}
            </div>
          </div>

          <div className="space-y-4">
            <form onSubmit={handleAnalystSubmit} className="rounded-[28px] border border-sand-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-xl font-semibold leading-tight text-ink-900">
                    {t(language, { en: "Expert Request Form" })}
                  </h3>
                  <p className="mt-1 text-sm leading-7 text-ink-500">
                    {t(language, {
                      en: "Choose the analysis style, select the module, describe the issue if needed, and ask your question."
                    })}
                  </p>
                </div>
                <ToneChip className="bg-amber-100 text-amber-800">{selectedAnalystProviderLabel}</ToneChip>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {analystRequestTemplates.map((template) => (
                  <button
                    key={template.id}
                    type="button"
                    onClick={() => applyAnalystTemplate(template.values)}
                    disabled={analystLoading}
                    className="rounded-full border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-brand-700 transition hover:border-brand-300 hover:bg-white disabled:opacity-70"
                  >
                    {template.label}
                  </button>
                ))}
              </div>

              {analystError ? (
                <div className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {analystError}
                </div>
              ) : null}

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <SelectField
                  label={t(language, { en: "AI Provider" })}
                  name="analyst_provider"
                  value={analystForm.provider}
                  onChange={(event) => updateAnalystFormField("provider", event.target.value)}
                  options={analystProviderOptions}
                />
                <SelectField
                  label={t(language, { en: "Analysis Mode" })}
                  name="analysis_mode"
                  value={analystForm.analysis_mode}
                  onChange={(event) => updateAnalystFormField("analysis_mode", event.target.value)}
                  options={analystModeOptions}
                />
                <SelectField
                  label={t(language, { en: "System Area" })}
                  name="system_area"
                  value={analystForm.system_area}
                  onChange={(event) => updateAnalystFormField("system_area", event.target.value)}
                  options={analystSystemAreaOptions}
                />
                <SelectField
                  label={t(language, { en: "Response Style" })}
                  name="response_style"
                  value={analystForm.response_style}
                  onChange={(event) => updateAnalystFormField("response_style", event.target.value)}
                  options={analystResponseStyleOptions}
                />
              </div>

              <div className="mt-4">
                <TextareaField
                  label={t(language, { en: "Issue / Situation" })}
                  name="issue_context"
                  value={analystForm.issue_context}
                  onChange={(event) => updateAnalystFormField("issue_context", event.target.value)}
                  rows={4}
                />
              </div>

              <div className="mt-4">
                <TextareaField
                  label={t(language, { en: "Question or Request" })}
                  name="analyst_question"
                  value={analystForm.question}
                  onChange={(event) => updateAnalystFormField("question", event.target.value)}
                  rows={6}
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm leading-7 text-ink-500">
                  {t(language, {
                    en: "The conversation resets automatically when report filters change so the analyst stays grounded in the current snapshot."
                  })}
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleAnalystReset}
                    disabled={analystLoading}
                    className="rounded-2xl border border-ink-200 px-4 py-3 text-sm font-semibold leading-tight text-ink-700 transition hover:bg-sand-50 disabled:opacity-70"
                  >
                    {t(language, { en: "Reset Form" })}
                  </button>
                  <button
                    type="submit"
                    disabled={analystLoading || !analystForm.question.trim()}
                    className="rounded-2xl bg-brand-500 px-5 py-3 text-sm font-semibold leading-tight text-white transition hover:bg-brand-600 disabled:opacity-70"
                  >
                    {analystLoading
                      ? t(language, { en: "Analyzing..." })
                      : t(language, { en: "Run Expert Analyst" })}
                  </button>
                </div>
              </div>
            </form>

            <div className="rounded-[28px] border border-sand-200 bg-sand-50/80 p-5">
              <h3 className="text-xl font-semibold leading-tight text-ink-900">
                {t(language, { en: "Current Context" })}
              </h3>
              <p className="mt-1 text-sm leading-7 text-ink-500">
                {t(language, {
                  en: "This is the context that shapes the answer right now."
                })}
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-white px-4 py-4">
                  <p className={metaLabelClass}>{t(language, { en: "Date Range" })}</p>
                  <p className="mt-2 text-sm font-semibold text-ink-900">
                    {formatDate(filters.start_date, language)} - {formatDate(filters.end_date, language)}
                  </p>
                </div>
                <div className="rounded-2xl bg-white px-4 py-4">
                  <p className={metaLabelClass}>{t(language, { en: "AI Focus" })}</p>
                  <p className="mt-2 text-sm font-semibold text-ink-900">{selectedFilterFocusLabel}</p>
                </div>
                <div className="rounded-2xl bg-white px-4 py-4">
                  <p className={metaLabelClass}>{t(language, { en: "Selected Module" })}</p>
                  <p className="mt-2 text-sm font-semibold text-ink-900">{selectedAnalystSystemAreaLabel}</p>
                </div>
                <div className="rounded-2xl bg-white px-4 py-4">
                  <p className={metaLabelClass}>{t(language, { en: "Answer Style" })}</p>
                  <p className="mt-2 text-sm font-semibold text-ink-900">{selectedAnalystResponseStyleLabel}</p>
                </div>
                <div className="rounded-2xl bg-white px-4 py-4">
                  <p className={metaLabelClass}>{t(language, { en: "Unpaid Month" })}</p>
                  <p className="mt-2 text-sm font-semibold text-ink-900">
                    {filters.unpaid_billing_month || "-"}
                  </p>
                </div>
                <div className="rounded-2xl bg-white px-4 py-4">
                  <p className={metaLabelClass}>{t(language, { en: "Utility Month" })}</p>
                  <p className="mt-2 text-sm font-semibold text-ink-900">
                    {filters.utility_billing_month || "-"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </SectionCard>

      <div className="grid gap-6 xl:grid-cols-2">
        <SectionCard
          title={t(language, { en: "Daily Income", km: "ចំណូលប្រចាំថ្ងៃ" })}
          subtitle={t(language, {
            en: "Collected amounts grouped by payment date.",
            km: "ចំនួនទឹកប្រាក់ដែលបានប្រមូល តាមកាលបរិច្ឆេទទូទាត់។"
          })}
        >
          <ReportTable
            rows={dailyIncomeRows}
            metaLabelClass={metaLabelClass}
            emptyTitle={t(language, { en: "No daily income records", km: "មិនមានកំណត់ត្រាចំណូលប្រចាំថ្ងៃ" })}
            emptyDescription={t(language, {
              en: "Try selecting a wider date range.",
              km: "សូមសាកជ្រើសរយៈពេលថ្ងៃឲ្យវែងជាងនេះ។"
            })}
            columns={[
              {
                header: t(language, { en: "Date", km: "កាលបរិច្ឆេទ" }),
                cellClassName: "w-[9rem] px-5 py-4 text-sm text-ink-700",
                render: (row) => <span className="whitespace-nowrap">{formatDate(row.payment_date, language)}</span>
              },
              {
                header: t(language, { en: "Amount", km: "ចំនួនទឹកប្រាក់" }),
                cellClassName: "w-[8rem] px-5 py-4 text-sm text-ink-700",
                render: (row) => (
                  <span className="whitespace-nowrap font-semibold text-ink-900">
                    {formatCurrency(row.total_amount, currency, language)}
                  </span>
                )
              }
            ]}
          />
        </SectionCard>

        <SectionCard
          title={t(language, { en: "Monthly Income", km: "ចំណូលប្រចាំខែ" })}
          subtitle={t(language, {
            en: "Recent month-by-month collection totals.",
            km: "ចំណូលប្រចាំខែសរុបថ្មីៗ តាមខែនីមួយៗ។"
          })}
        >
          <ReportTable
            rows={monthlyIncomeRows}
            metaLabelClass={metaLabelClass}
            emptyTitle={t(language, { en: "No monthly income records", km: "មិនមានកំណត់ត្រាចំណូលប្រចាំខែ" })}
            emptyDescription={t(language, {
              en: "Monthly totals will appear here once payments are recorded.",
              km: "ចំណូលប្រចាំខែនឹងបង្ហាញនៅទីនេះ ពេលមានការទូទាត់ត្រូវបានកត់ត្រា។"
            })}
            columns={[
              {
                header: t(language, { en: "Month", km: "ខែ" }),
                cellClassName: "w-[10rem] px-5 py-4 text-sm text-ink-700",
                render: (row) => <span className="whitespace-nowrap">{formatMonth(row.month, language)}</span>
              },
              {
                header: t(language, { en: "Amount", km: "ចំនួនទឹកប្រាក់" }),
                cellClassName: "w-[8rem] px-5 py-4 text-sm text-ink-700",
                render: (row) => (
                  <span className="whitespace-nowrap font-semibold text-ink-900">
                    {formatCurrency(row.total_amount, currency, language)}
                  </span>
                )
              }
            ]}
          />
        </SectionCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <SectionCard
          title={t(language, { en: "Occupancy Summary", km: "សង្ខេបស្ថានភាពបន្ទប់" })}
          subtitle={t(language, {
            en: "Room status counts across the property.",
            km: "ចំនួនបន្ទប់តាមស្ថានភាពនីមួយៗ។"
          })}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {occupancySummary.length === 0 ? (
              <EmptyState
                title={t(language, { en: "No occupancy data", km: "មិនមានទិន្នន័យស្ថានភាពបន្ទប់" })}
                description={t(language, {
                  en: "Room occupancy metrics will appear here once room data exists.",
                  km: "ទិន្នន័យស្ថានភាពបន្ទប់នឹងបង្ហាញនៅទីនេះ ពេលមានទិន្នន័យបន្ទប់។"
                })}
              />
            ) : (
              occupancySummary.map((row) => (
                <div key={row.status} className="app-soft-card rounded-[28px] border border-sand-200 bg-sand-50 p-5">
                  <div className="flex items-center justify-between gap-3">
                    <StatusBadge status={row.status} />
                    <p className="whitespace-nowrap text-3xl font-semibold text-ink-900">{row.count}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </SectionCard>

        <SectionCard
          title={t(language, { en: "Contracts Expiring", km: "កិច្ចសន្យាជិតផុតកំណត់" })}
          subtitle={t(language, {
            en: "Active contracts that need follow-up within the selected alert window.",
            km: "កិច្ចសន្យាសកម្មដែលត្រូវតាមដានក្នុងរយៈពេលថ្ងៃដែលបានជ្រើស។"
          })}
        >
          <ReportTable
            rows={contractsExpiringRows}
            metaLabelClass={metaLabelClass}
            emptyTitle={t(language, { en: "No contracts expiring", km: "មិនមានកិច្ចសន្យាជិតផុតកំណត់" })}
            emptyDescription={t(language, {
              en: "Active contracts ending soon will appear here.",
              km: "កិច្ចសន្យាសកម្មដែលជិតផុតកំណត់នឹងបង្ហាញនៅទីនេះ។"
            })}
            columns={[
              {
                header: t(language, { en: "Room", km: "បន្ទប់" }),
                cellClassName: "w-[6rem] px-5 py-4 text-sm text-ink-700",
                render: (row) => <span className="truncate" title={row.room_number}>{row.room_number}</span>
              },
              {
                header: t(language, { en: "Tenant", km: "អ្នកជួល" }),
                cellClassName: "w-[10rem] px-5 py-4 text-sm text-ink-700",
                render: (row) => (
                  <span className="block truncate" title={row.tenant_name}>
                    {row.tenant_name}
                  </span>
                )
              },
              {
                header: t(language, { en: "End Date", km: "ថ្ងៃបញ្ចប់" }),
                cellClassName: "w-[8rem] px-5 py-4 text-sm text-ink-700",
                render: (row) => <span className="whitespace-nowrap">{formatDate(row.end_date, language)}</span>
              },
              {
                header: t(language, { en: "Status", km: "ស្ថានភាព" }),
                cellClassName: "w-[7rem] px-5 py-4 text-sm text-ink-700",
                render: (row) => <StatusBadge status={row.contract_status} />
              }
            ]}
          />
        </SectionCard>
      </div>

      <SectionCard
        title={t(language, { en: "Unpaid Invoices", km: "វិក្កយបត្រមិនទាន់បង់" })}
        subtitle={t(language, {
          en: "Open balances that still require collection attention.",
          km: "វិក្កយបត្រដែលនៅមានសមតុល្យសល់ និងត្រូវការតាមដានការប្រមូលប្រាក់។"
        })}
      >
        <ReportTable
          rows={unpaidInvoicesRows}
          metaLabelClass={metaLabelClass}
          emptyTitle={t(language, { en: "No unpaid invoices", km: "មិនមានវិក្កយបត្រមិនទាន់បង់" })}
          emptyDescription={t(language, {
            en: "No unpaid or partial invoices matched the selected month.",
            km: "មិនមានវិក្កយបត្រមិនទាន់បង់ ឬបង់មិនគ្រប់ ដែលត្រូវនឹងខែដែលបានជ្រើស។"
          })}
          columns={[
            {
              header: t(language, { en: "Invoice", km: "វិក្កយបត្រ" }),
              cellClassName: "w-[10rem] px-5 py-4 text-sm text-ink-700",
              render: (row) => (
                <span className="block truncate font-medium text-ink-900" title={row.invoice_number}>
                  {row.invoice_number}
                </span>
              )
            },
            {
              header: t(language, { en: "Room", km: "បន្ទប់" }),
              cellClassName: "w-[6rem] px-5 py-4 text-sm text-ink-700",
              key: "room_number"
            },
            {
              header: t(language, { en: "Tenant", km: "អ្នកជួល" }),
              cellClassName: "w-[10rem] px-5 py-4 text-sm text-ink-700",
              render: (row) => (
                <span className="block truncate" title={row.tenant_name}>
                  {row.tenant_name}
                </span>
              )
            },
            {
              header: t(language, { en: "Balance", km: "នៅសល់" }),
              cellClassName: "w-[8rem] px-5 py-4 text-sm text-ink-700",
              render: (row) => (
                <span className="whitespace-nowrap font-semibold text-ink-900">
                  {formatCurrency(row.balance_due, currency, language)}
                </span>
              )
            },
            {
              header: t(language, { en: "Status", km: "ស្ថានភាព" }),
              cellClassName: "w-[7rem] px-5 py-4 text-sm text-ink-700",
              render: (row) => <StatusBadge status={row.invoice_status} />
            }
          ]}
        />
      </SectionCard>

      <div className="grid gap-6 xl:grid-cols-2">
        <SectionCard
          title={t(language, { en: "Tenant List Report", km: "របាយការណ៍បញ្ជីអ្នកជួល" })}
          subtitle={t(language, {
            en: "Core tenant profile data with current room and contract context.",
            km: "ព័ត៌មានសំខាន់របស់អ្នកជួលជាមួយបន្ទប់ និងកិច្ចសន្យាបច្ចុប្បន្ន។"
          })}
        >
          <ReportTable
            rows={tenantListRows}
            metaLabelClass={metaLabelClass}
            emptyTitle={t(language, { en: "No tenant records", km: "មិនមានកំណត់ត្រាអ្នកជួល" })}
            emptyDescription={t(language, {
              en: "Tenant report data will appear here once records exist.",
              km: "ទិន្នន័យរបាយការណ៍អ្នកជួលនឹងបង្ហាញនៅទីនេះ ពេលមានកំណត់ត្រា។"
            })}
            columns={[
              {
                header: t(language, { en: "Name", km: "ឈ្មោះ" }),
                cellClassName: "w-[10rem] px-5 py-4 text-sm text-ink-700",
                render: (row) => (
                  <span className="block truncate font-medium text-ink-900" title={row.full_name}>
                    {row.full_name}
                  </span>
                )
              },
              {
                header: t(language, { en: "Phone", km: "លេខទូរស័ព្ទ" }),
                cellClassName: "w-[8rem] px-5 py-4 text-sm text-ink-700",
                key: "phone"
              },
              {
                header: t(language, { en: "Gender", km: "ភេទ" }),
                cellClassName: "w-[6rem] px-5 py-4 text-sm text-ink-700",
                render: (row) => <span className="truncate">{translateEnum(language, row.gender)}</span>
              },
              {
                header: t(language, { en: "Room", km: "បន្ទប់" }),
                cellClassName: "w-[6rem] px-5 py-4 text-sm text-ink-700",
                render: (row) => row.room_number || "-"
              },
              {
                header: t(language, { en: "Contract", km: "កិច្ចសន្យា" }),
                cellClassName: "w-[7rem] px-5 py-4 text-sm text-ink-700",
                render: (row) => (row.contract_status ? <StatusBadge status={row.contract_status} /> : "-")
              }
            ]}
          />
        </SectionCard>

        <SectionCard
          title={t(language, { en: "Utility Usage Report", km: "របាយការណ៍ការប្រើប្រាស់ទឹកភ្លើង" })}
          subtitle={t(language, {
            en: "Usage and utility totals for the selected billing month.",
            km: "ការប្រើប្រាស់ និងសរុបទឹកភ្លើងសម្រាប់ខែវិក្កយបត្រដែលបានជ្រើស។"
          })}
        >
          <ReportTable
            rows={utilityUsageRows}
            metaLabelClass={metaLabelClass}
            emptyTitle={t(language, { en: "No utility usage records", km: "មិនមានកំណត់ត្រាការប្រើប្រាស់ទឹកភ្លើង" })}
            emptyDescription={t(language, {
              en: "Utility usage will appear here once readings are recorded for the selected month.",
              km: "ការប្រើប្រាស់ទឹកភ្លើងនឹងបង្ហាញនៅទីនេះ ពេលមានការកត់ត្រាសម្រាប់ខែដែលបានជ្រើស។"
            })}
            columns={[
              {
                header: t(language, { en: "Room", km: "បន្ទប់" }),
                cellClassName: "w-[6rem] px-5 py-4 text-sm text-ink-700",
                key: "room_number"
              },
              {
                header: t(language, { en: "Billing", km: "ខែវិក្កយបត្រ" }),
                cellClassName: "w-[9rem] px-5 py-4 text-sm text-ink-700",
                render: (row) => <span className="whitespace-nowrap">{formatMonth(row.billing_month, language)}</span>
              },
              {
                header: t(language, { en: "Water", km: "ទឹក" }),
                cellClassName: "w-[6rem] px-5 py-4 text-sm text-ink-700",
                key: "water_usage"
              },
              {
                header: t(language, { en: "Electric", km: "ភ្លើង" }),
                cellClassName: "w-[6rem] px-5 py-4 text-sm text-ink-700",
                key: "electricity_usage"
              },
              {
                header: t(language, { en: "Total", km: "សរុប" }),
                cellClassName: "w-[8rem] px-5 py-4 text-sm text-ink-700",
                render: (row) => (
                  <span className="whitespace-nowrap font-semibold text-ink-900">
                    {formatCurrency(
                      Number(row.water_total || 0) + Number(row.electricity_total || 0),
                      currency,
                      language
                    )}
                  </span>
                )
              }
            ]}
          />
        </SectionCard>
      </div>
    </div>
  );
}
