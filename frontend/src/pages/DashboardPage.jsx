import { useEffect, useState } from "react";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorState from "../components/ui/ErrorState.jsx";
import LoadingState from "../components/ui/LoadingState.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import SectionCard from "../components/ui/SectionCard.jsx";
import StatusBadge from "../components/ui/StatusBadge.jsx";
import SummaryStatCard from "../components/ui/SummaryStatCard.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { reportsService } from "../services/reportsService.js";
import { settingsService } from "../services/settingsService.js";
import { formatCurrency, formatDate, formatMonth } from "../utils/format.js";
import { t } from "../utils/i18n.js";

function DashboardTable({ columns, rows, emptyTitle, emptyDescription, metaLabelClass }) {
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
            {rows.map((row, index) => (
              <tr
                key={row.id || row.invoice_number || row.payment_date || row.room_number || index}
                className="app-table-row align-top transition hover:bg-sand-50/60"
              >
                {columns.map((column) => (
                  <td key={column.header} className={column.cellClassName || "px-5 py-4 text-sm text-ink-700"}>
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

export default function DashboardPage() {
  const { language } = useLanguage();
  const [summary, setSummary] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const metaLabelClass =
    language === "km"
      ? "text-sm font-semibold text-ink-500"
      : "text-xs font-semibold uppercase tracking-[0.18em] text-ink-500";

  const loadDashboard = async () => {
    setLoading(true);
    setError("");

    try {
      const [dashboardData, settingsData] = await Promise.all([
        reportsService.dashboardSummary(),
        settingsService.getSettings()
      ]);

      setSummary(dashboardData);
      setSettings(settingsData);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, {
            en: "Unable to load dashboard",
            km: "មិនអាចទាញទិន្នន័យផ្ទាំងគ្រប់គ្រងបានទេ"
          })
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return <LoadingState label={t(language, { en: "Loading dashboard...", km: "កំពុងផ្ទុកផ្ទាំងគ្រប់គ្រង..." })} />;
  }

  if (error && !summary) {
    return <ErrorState message={error} onRetry={loadDashboard} />;
  }

  const currency = settings?.default_currency || "USD";
  const roomStats = summary?.room_stats || {};
  const tenantSummary = summary?.tenant_summary || {};
  const invoiceSummary = summary?.invoice_summary || {};
  const incomeSummary = summary?.income_summary || {};
  const contractAlerts = summary?.contract_alerts || {};
  const occupancyRate = roomStats.total_rooms
    ? Math.round((Number(roomStats.occupied_rooms || 0) / Number(roomStats.total_rooms || 1)) * 100)
    : 0;

  const summaryCards = [
    {
      label: t(language, { en: "Total Rooms", km: "បន្ទប់សរុប" }),
      value: roomStats.total_rooms || 0,
      hint: t(language, { en: "Rooms tracked in the system", km: "ចំនួនបន្ទប់ដែលមាននៅក្នុងប្រព័ន្ធ" }),
      tone: "bg-white"
    },
    {
      label: t(language, { en: "Occupied Rooms", km: "បន្ទប់មានអ្នកជួល" }),
      value: roomStats.occupied_rooms || 0,
      hint: t(language, {
        en: `${occupancyRate}% occupancy rate`,
        km: `អត្រាកាន់កាប់ ${occupancyRate}%`
      }),
      tone: "bg-emerald-50"
    },
    {
      label: t(language, { en: "Available Rooms", km: "បន្ទប់ទំនេរ" }),
      value: roomStats.available_rooms || 0,
      hint: t(language, { en: "Ready for new tenants", km: "រួចរាល់សម្រាប់អ្នកជួលថ្មី" }),
      tone: "bg-sky-50"
    },
    {
      label: t(language, { en: "Total Tenants", km: "អ្នកជួលសរុប" }),
      value: tenantSummary.total_tenants || 0,
      hint: t(language, { en: "Active tenant records", km: "បញ្ជីអ្នកជួលដែលកំពុងដំណើរការ" }),
      tone: "bg-white"
    },
    {
      label: t(language, { en: "Unpaid Invoices", km: "វិក្កយបត្រមិនទាន់បង់" }),
      value: invoiceSummary.unpaid_invoices_count || 0,
      hint: t(language, { en: "Need collection follow-up", km: "ត្រូវតាមដានការប្រមូលប្រាក់" }),
      tone: "bg-amber-50"
    },
    {
      label: t(language, { en: "Partial Paid", km: "បង់ខ្លះ" }),
      value: invoiceSummary.partial_paid_invoices_count || 0,
      hint: t(language, { en: "Invoices with balance left", km: "វិក្កយបត្រដែលនៅសល់តុល្យ" }),
      tone: "bg-white"
    },
    {
      label: t(language, { en: "Monthly Revenue", km: "ចំណូលប្រចាំខែ" }),
      value: formatCurrency(incomeSummary.monthly_revenue, currency, language),
      hint: t(language, { en: "Collected this month", km: "ប្រាក់ដែលប្រមូលបានក្នុងខែនេះ" }),
      tone: "bg-brand-50"
    },
    {
      label: t(language, { en: "Utility Revenue", km: "ចំណូលទឹកភ្លើង" }),
      value: formatCurrency(incomeSummary.utility_revenue, currency, language),
      hint: t(language, { en: "From billed utilities", km: "ពីការគិតថ្លៃទឹក និង ភ្លើង" }),
      tone: "bg-white"
    }
  ];

  const recentInvoiceColumns = [
    {
      header: t(language, { en: "Invoice", km: "វិក្កយបត្រ" }),
      cellClassName: "w-[9rem] px-5 py-4 text-sm text-ink-700",
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink-900" title={row.invoice_number}>
            {row.invoice_number}
          </p>
          <p
            className="mt-1 truncate text-xs text-ink-500"
            title={`${t(language, { en: "Room", km: "បន្ទប់" })} ${row.room_number}`}
          >
            {t(language, { en: "Room", km: "បន្ទប់" })} {row.room_number}
          </p>
        </div>
      )
    },
    {
      header: t(language, { en: "Tenant", km: "អ្នកជួល" }),
      cellClassName: "w-[8rem] px-5 py-4 text-sm text-ink-700",
      render: (row) => (
        <span className="block truncate font-medium text-ink-900" title={row.tenant_name}>
          {row.tenant_name}
        </span>
      )
    },
    {
      header: t(language, { en: "Billing", km: "ខែវិក្កយបត្រ" }),
      cellClassName: "w-[8rem] px-5 py-4 text-sm text-ink-700",
      render: (row) => <span className="whitespace-nowrap">{formatMonth(row.billing_month, language)}</span>
    },
    {
      header: t(language, { en: "Total", km: "សរុប" }),
      cellClassName: "w-[7rem] px-5 py-4 text-sm text-ink-700",
      render: (row) => (
        <span className="whitespace-nowrap font-semibold text-ink-900">
          {formatCurrency(row.total_amount, currency, language)}
        </span>
      )
    },
    {
      header: t(language, { en: "Status", km: "ស្ថានភាព" }),
      cellClassName: "w-[7rem] px-5 py-4 text-sm text-ink-700",
      render: (row) => <StatusBadge status={row.invoice_status} />
    },
    {
      header: t(language, { en: "Balance", km: "នៅសល់" }),
      cellClassName: "w-[7rem] px-5 py-4 text-sm text-ink-700",
      render: (row) => (
        <span className="whitespace-nowrap font-semibold text-ink-900">
          {formatCurrency(row.balance_due, currency, language)}
        </span>
      )
    }
  ];

  const recentPaymentColumns = [
    {
      header: t(language, { en: "Date", km: "កាលបរិច្ឆេទ" }),
      cellClassName: "w-[8rem] px-5 py-4 text-sm text-ink-700",
      render: (row) => <span className="whitespace-nowrap">{formatDate(row.payment_date, language)}</span>
    },
    {
      header: t(language, { en: "Collection", km: "ការប្រមូលប្រាក់" }),
      cellClassName: "w-[13rem] px-5 py-4 text-sm text-ink-700",
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink-900" title={row.tenant_name}>
            {row.tenant_name}
          </p>
          <p
            className="mt-1 truncate text-xs text-ink-500"
            title={`${t(language, { en: "Room", km: "បន្ទប់" })} ${row.room_number} • ${row.invoice_number}`}
          >
            {t(language, { en: "Room", km: "បន្ទប់" })} {row.room_number} • {row.invoice_number}
          </p>
        </div>
      )
    },
    {
      header: t(language, { en: "Method", km: "វិធីទូទាត់" }),
      cellClassName: "w-[7rem] px-5 py-4 text-sm text-ink-700",
      render: (row) => <StatusBadge status={row.payment_method} />
    },
    {
      header: t(language, { en: "Amount", km: "ចំនួនប្រាក់" }),
      cellClassName: "w-[7rem] px-5 py-4 text-sm text-ink-700",
      render: (row) => (
        <span className="whitespace-nowrap font-semibold text-ink-900">
          {formatCurrency(row.amount, currency, language)}
        </span>
      )
    }
  ];

  const occupancyStatus = roomStats.occupied_rooms > 0 ? "occupied" : "available";
  const occupancyLabel = t(language, { en: "Occupancy Rate", km: "អត្រាកាន់កាប់" });
  const reservedLabel = t(language, { en: "Reserved Rooms", km: "បន្ទប់បានកក់" });
  const maintenanceLabel = t(language, { en: "Maintenance Rooms", km: "បន្ទប់ជួសជុល" });
  const expiringSoonLabel = t(language, { en: "Contracts Expiring in 7 Days", km: "កិច្ចសន្យាផុតកំណត់ក្នុង 7 ថ្ងៃ" });
  const expiringSoonHint = t(language, {
    en: "Short-term renewals that need immediate follow-up.",
    km: "កិច្ចសន្យារយៈពេលខ្លីដែលត្រូវការតាមដានភ្លាមៗ។"
  });
  const horizonLabel = t(language, { en: "30-Day Horizon", km: "ក្នុងរយៈពេល 30 ថ្ងៃ" });
  const balanceLabel = t(language, { en: "Outstanding Balance", km: "ប្រាក់នៅសល់សរុប" });

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(language, { en: "Dashboard", km: "ផ្ទាំងគ្រប់គ្រង" })}
        subtitle={t(language, {
          en: "A compact view of occupancy, collections, invoices, and contract alerts across the property.",
          km: "មើលសង្ខេបស្ថានភាពបន្ទប់ ការប្រមូលប្រាក់ វិក្កយបត្រ និងការជូនដំណឹងកិច្ចសន្យា នៅក្នុងទីតាំងជួលទាំងមូល។"
        })}
      />

      {error ? <div className="app-flash-error rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => (
          <SummaryStatCard
            key={card.label}
            label={card.label}
            value={card.value}
            hint={card.hint}
            tone={card.tone}
          />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <SectionCard
          title={t(language, { en: "Recent Invoices", km: "វិក្កយបត្រថ្មីៗ" })}
          subtitle={t(language, {
            en: "Keep an eye on the latest issued invoices and their remaining balances.",
            km: "តាមដានវិក្កយបត្រដែលទើបចេញថ្មីៗ និងតុល្យដែលនៅសល់។"
          })}
        >
          <DashboardTable
            rows={summary?.recent_invoices || []}
            columns={recentInvoiceColumns}
            metaLabelClass={metaLabelClass}
            emptyTitle={t(language, { en: "No recent invoices", km: "មិនមានវិក្កយបត្រថ្មីៗ" })}
            emptyDescription={t(language, {
              en: "Newly issued invoices will appear here once billing starts.",
              km: "វិក្កយបត្រដែលទើបចេញថ្មីៗ នឹងបង្ហាញនៅទីនេះពេលចាប់ផ្តើមគិតវិក្កយបត្រ។"
            })}
          />
        </SectionCard>

        <div className="space-y-6">
          <SectionCard
            title={t(language, { en: "Occupancy Overview", km: "ស្ថានភាពបន្ទប់សង្ខេប" })}
            subtitle={t(language, {
              en: "Track current use of the property together with rooms that need attention.",
              km: "តាមដានការប្រើប្រាស់ទីតាំងជួលបច្ចុប្បន្ន និងបន្ទប់ដែលត្រូវការតាមដាន។"
            })}
          >
            <div className="app-dashboard-panel rounded-[28px] border border-sand-200 bg-sand-50 p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className={`${metaLabelClass} truncate`} title={occupancyLabel}>
                    {occupancyLabel}
                  </p>
                  <p className="mt-3 whitespace-nowrap text-4xl font-semibold text-ink-900">{occupancyRate}%</p>
                </div>
                <StatusBadge status={occupancyStatus} />
              </div>
              <div className="app-progress-track mt-5 h-3 overflow-hidden rounded-full bg-white">
                <div
                  className="app-progress-fill h-full rounded-full bg-brand-500 transition-all"
                  style={{ width: `${Math.min(occupancyRate, 100)}%` }}
                />
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="app-dashboard-mini-card rounded-2xl bg-white px-4 py-4">
                  <p className={`${metaLabelClass} truncate`} title={reservedLabel}>
                    {reservedLabel}
                  </p>
                  <p className="mt-2 whitespace-nowrap text-2xl font-semibold text-ink-900">
                    {roomStats.reserved_rooms || 0}
                  </p>
                </div>
                <div className="app-dashboard-mini-card rounded-2xl bg-white px-4 py-4">
                  <p className={`${metaLabelClass} truncate`} title={maintenanceLabel}>
                    {maintenanceLabel}
                  </p>
                  <p className="mt-2 whitespace-nowrap text-2xl font-semibold text-ink-900">
                    {roomStats.maintenance_rooms || 0}
                  </p>
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title={t(language, { en: "Alerts & Balances", km: "ការជូនដំណឹង និងសមតុល្យ" })}
            subtitle={t(language, {
              en: "Focus on urgent contract renewals and open balances that need action.",
              km: "ផ្តោតលើកិច្ចសន្យាដែលជិតផុតកំណត់ និងសមតុល្យដែលត្រូវការតាមដាន។"
            })}
          >
            <div className="grid gap-4">
              <div className="app-dashboard-panel app-dashboard-panel-amber rounded-[28px] border border-amber-100 bg-amber-50 p-5">
                <p className={`${metaLabelClass} truncate`} title={expiringSoonLabel}>
                  {expiringSoonLabel}
                </p>
                <p className="mt-3 whitespace-nowrap text-4xl font-semibold text-ink-900">
                  {contractAlerts.expiring_within_7_days || 0}
                </p>
                <p className="mt-2 truncate text-sm text-ink-500" title={expiringSoonHint}>
                  {expiringSoonHint}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="app-dashboard-mini-card rounded-[28px] border border-sand-200 bg-white p-5">
                  <p className={`${metaLabelClass} truncate`} title={horizonLabel}>
                    {horizonLabel}
                  </p>
                  <p className="mt-3 whitespace-nowrap text-3xl font-semibold text-ink-900">
                    {contractAlerts.expiring_within_30_days || 0}
                  </p>
                </div>
                <div className="app-dashboard-mini-card rounded-[28px] border border-sand-200 bg-white p-5">
                  <p className={`${metaLabelClass} truncate`} title={balanceLabel}>
                    {balanceLabel}
                  </p>
                  <p className="mt-3 whitespace-nowrap text-3xl font-semibold text-ink-900">
                    {formatCurrency(invoiceSummary.outstanding_balance, currency, language)}
                  </p>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>

      <SectionCard
        title={t(language, { en: "Recent Payments", km: "ការទូទាត់ថ្មីៗ" })}
        subtitle={t(language, {
          en: "Latest collection activity with payment method and invoice reference.",
          km: "សកម្មភាពប្រមូលប្រាក់ថ្មីៗ ជាមួយវិធីទូទាត់ និងលេខវិក្កយបត្រ។"
        })}
      >
        <DashboardTable
          rows={summary?.recent_payments || []}
          columns={recentPaymentColumns}
          metaLabelClass={metaLabelClass}
          emptyTitle={t(language, { en: "No recent payments", km: "មិនមានការទូទាត់ថ្មីៗ" })}
          emptyDescription={t(language, {
            en: "Recorded collections will appear here once payments are saved.",
            km: "ការទូទាត់ដែលបានកត់ត្រា នឹងបង្ហាញនៅទីនេះពេលរក្សាទុកជោគជ័យ។"
          })}
        />
      </SectionCard>
    </div>
  );
}
