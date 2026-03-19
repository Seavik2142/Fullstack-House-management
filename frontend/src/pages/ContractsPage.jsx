import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorState from "../components/ui/ErrorState.jsx";
import LoadingState from "../components/ui/LoadingState.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import SectionCard from "../components/ui/SectionCard.jsx";
import SelectField from "../components/ui/SelectField.jsx";
import StatusBadge from "../components/ui/StatusBadge.jsx";
import SummaryStatCard from "../components/ui/SummaryStatCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useNotifier } from "../context/NotificationContext.jsx";
import { contractsService } from "../services/contractsService.js";
import { contractStatuses } from "../utils/constants.js";
import { formatCurrency, formatDate } from "../utils/format.js";
import { buildEnumOptions, t } from "../utils/i18n.js";

export default function ContractsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language } = useLanguage();
  const { showError, showSuccess } = useNotifier();
  const [contracts, setContracts] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [error, setError] = useState("");

  const metaLabelClass =
    language === "km"
      ? "text-sm font-semibold text-ink-500"
      : "text-xs font-semibold uppercase tracking-[0.18em] text-ink-500";

  const loadContracts = async ({ preserveView = false } = {}) => {
    if (!preserveView) {
      setLoading(true);
    }
    setError("");

    try {
      const data = await contractsService.list({ status: status || undefined });
      setContracts(data);
      setLoadedOnce(true);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, { en: "Unable to load contracts", km: "មិនអាចផ្ទុកកិច្ចសន្យាបានទេ" })
      );
    } finally {
      if (!preserveView) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadContracts({ preserveView: loadedOnce });
  }, [status]);

  const updateStatus = async (contractId, contractStatus) => {
    try {
      await contractsService.updateStatus(contractId, { contract_status: contractStatus });
      showSuccess(
        t(language, {
          en: "Contract status updated successfully",
          km: "បានកែស្ថានភាពកិច្ចសន្យាដោយជោគជ័យ។"
        })
      );
      loadContracts({ preserveView: loadedOnce });
    } catch (requestError) {
      const errorMessage =
        requestError.response?.data?.message ||
        t(language, { en: "Unable to update contract status", km: "មិនអាចកែស្ថានភាពកិច្ចសន្យាបានទេ។" });
      setError(errorMessage);
      showError(errorMessage);
    }
  };

  if (loading) {
    return <LoadingState label={t(language, { en: "Loading contracts...", km: "កំពុងផ្ទុកកិច្ចសន្យា..." })} />;
  }

  if (error && !loadedOnce) {
    return <ErrorState message={error} onRetry={loadContracts} />;
  }

  const now = new Date();
  const activeContracts = contracts.filter((contract) => contract.contract_status === "active").length;
  const pendingContracts = contracts.filter((contract) => contract.contract_status === "pending").length;
  const closedContracts = contracts.filter((contract) => ["expired", "terminated"].includes(contract.contract_status)).length;
  const expiringSoon = contracts.filter((contract) => {
    if (contract.contract_status !== "active" || !contract.end_date) {
      return false;
    }

    const endDate = new Date(contract.end_date);
    const daysLeft = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
    return daysLeft >= 0 && daysLeft <= 30;
  }).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(language, { en: "Contracts", km: "កិច្ចសន្យា" })}
        subtitle={t(language, {
          en: "Track active, pending, expiring, and completed rental agreements in one clean view.",
          km: "តាមដានកិច្ចសន្យាជួលដែលកំពុងសកម្ម កំពុងរង់ចាំ ជិតផុតកំណត់ និងបានបញ្ចប់ នៅក្នុងទិដ្ឋភាពតែមួយ។"
        })}
        actions={
          user?.role === "admin"
            ? [
                <Link
                  key="new-contract"
                  to="/contracts/new"
                  className="rounded-2xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-600"
                >
                  {t(language, { en: "New Contract", km: "បន្ថែមកិច្ចសន្យា" })}
                </Link>
              ]
            : null
        }
      />

      {error ? <div className="app-flash-error rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryStatCard
          label={t(language, { en: "All Contracts", km: "កិច្ចសន្យាសរុប" })}
          value={contracts.length}
          hint={t(language, { en: "Every saved contract", km: "កិច្ចសន្យាទាំងអស់ក្នុងប្រព័ន្ធ" })}
        />
        <SummaryStatCard
          label={t(language, { en: "Active", km: "សកម្ម" })}
          value={activeContracts}
          hint={t(language, { en: "Currently running contracts", km: "កិច្ចសន្យាដែលកំពុងមានសុពលភាព" })}
          tone="bg-emerald-50"
        />
        <SummaryStatCard
          label={t(language, { en: "Pending", km: "កំពុងរង់ចាំ" })}
          value={pendingContracts}
          hint={t(language, { en: "Ready to start soon", km: "ត្រៀមចាប់ផ្តើមក្នុងពេលឆាប់ៗ" })}
          tone="bg-amber-50"
        />
        <SummaryStatCard
          label={t(language, { en: "Expiring Soon", km: "ជិតផុតកំណត់" })}
          value={expiringSoon}
          hint={t(language, { en: "Within the next 30 days", km: "ក្នុងរយៈពេល 30 ថ្ងៃខាងមុខ" })}
          tone="bg-sky-50"
        />
      </div>

      <SectionCard
        title={t(language, { en: "Filters", km: "តម្រង" })}
        subtitle={t(language, {
          en: "Focus on a specific contract stage from the list below.",
          km: "ជ្រើសមើលតែស្ថានភាពកិច្ចសន្យាដែលអ្នកចង់តាមដាន។"
        })}
      >
        <div className="max-w-sm">
          <SelectField
            label={t(language, { en: "Status", km: "ស្ថានភាព" })}
            name="status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            options={buildEnumOptions(language, contractStatuses)}
          />
        </div>
      </SectionCard>

      <SectionCard
        title={t(language, { en: "Contract List", km: "បញ្ជីកិច្ចសន្យា" })}
        subtitle={t(language, {
          en: "Review room, tenant, schedule, rent, and next actions in one structured table.",
          km: "ពិនិត្យបន្ទប់ អ្នកជួល កាលវិភាគ ថ្លៃជួល និងសកម្មភាពបន្ទាប់ នៅក្នុងតារាងដែលរៀបចំបានច្បាស់។"
        })}
      >
        {contracts.length === 0 ? (
          <EmptyState
            title={t(language, { en: "No contracts found", km: "មិនមានកិច្ចសន្យា" })}
            description={t(language, {
              en: "Try changing the filter or create a new contract.",
              km: "សូមប្ដូរតម្រង ឬបង្កើតកិច្ចសន្យាថ្មីមួយ។"
            })}
          />
        ) : (
          <div className="app-table-shell overflow-hidden rounded-[28px] border border-sand-200 bg-white">
            <div className="overflow-x-auto">
              <table className="app-table min-w-full divide-y divide-sand-200">
                <thead className="bg-sand-50/80">
                  <tr>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Contract", km: "កិច្ចសន្យា" })}
                    </th>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Schedule", km: "កាលវិភាគ" })}
                    </th>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Rent", km: "ថ្លៃជួល" })}
                    </th>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Status", km: "ស្ថានភាព" })}
                    </th>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Actions", km: "សកម្មភាព" })}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-200">
                  {contracts.map((row) => (
                    <tr key={row.id} className="app-table-row align-top transition hover:bg-sand-50/60">
                      <td className="px-5 py-4">
                        <div className="min-w-0">
                          <p className="font-semibold text-ink-900">{row.room_number}</p>
                          <p
                            className="mt-1 max-w-[15rem] text-sm text-ink-500 [overflow-wrap:anywhere]"
                            title={row.tenant_name}
                          >
                            {row.tenant_name}
                          </p>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm text-ink-700">
                        <p>
                          {formatDate(row.start_date, language)} - {formatDate(row.end_date, language)}
                        </p>
                        <p className="mt-1 text-xs text-ink-500">
                          {t(language, { en: "Deposit", km: "កក់" })}:{" "}
                          {formatCurrency(row.deposit_amount, "USD", language)}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-sm text-ink-700">
                        <p className="font-semibold text-ink-900">
                          {formatCurrency(row.monthly_rent, "USD", language)}
                        </p>
                        <p className="mt-1 text-xs text-ink-500">
                          {t(language, { en: "Monthly", km: "ប្រចាំខែ" })}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={row.contract_status} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          {user?.role === "admin" ? (
                            <>
                              <button
                                type="button"
                                onClick={() => navigate(`/contracts/${row.id}/edit`)}
                                className="rounded-xl border border-ink-200 px-3 py-2 text-xs font-medium text-ink-700 transition hover:bg-sand-50"
                              >
                                {t(language, { en: "Edit", km: "កែប្រែ" })}
                              </button>
                              {row.contract_status === "active" ? (
                                <button
                                  type="button"
                                  onClick={() => updateStatus(row.id, "terminated")}
                                  className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-50"
                                >
                                  {t(language, { en: "Terminate", km: "បញ្ចប់" })}
                                </button>
                              ) : null}
                            </>
                          ) : (
                            <span className="rounded-xl border border-ink-200 px-3 py-2 text-xs text-ink-500">
                              {t(language, { en: "View only", km: "មើលបានតែប៉ុណ្ណោះ" })}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title={t(language, { en: "Contract Summary", km: "សង្ខេបកិច្ចសន្យា" })}
        subtitle={t(language, {
          en: "A quick overview of closed contracts for audit and follow-up.",
          km: "ទិដ្ឋភាពរហ័សសម្រាប់កិច្ចសន្យាដែលបានបញ្ចប់ ដើម្បីងាយតាមដាន និងពិនិត្យឡើងវិញ។"
        })}
      >
        <div className="app-soft-panel rounded-[28px] border border-sand-200 bg-sand-50 p-5">
          <p className={metaLabelClass}>{t(language, { en: "Closed Contracts", km: "កិច្ចសន្យាដែលបានបញ្ចប់" })}</p>
          <p className="mt-3 text-4xl font-semibold text-ink-900">{closedContracts}</p>
          <p className="mt-2 text-sm text-ink-500">
            {t(language, {
              en: "Includes expired and terminated agreements.",
              km: "រួមមានកិច្ចសន្យាផុតកំណត់ និងកិច្ចសន្យាដែលបានបញ្ចប់។"
            })}
          </p>
        </div>
      </SectionCard>
    </div>
  );
}
