import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ConfirmDialog from "../components/ui/ConfirmDialog.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorState from "../components/ui/ErrorState.jsx";
import FormField from "../components/ui/FormField.jsx";
import LoadingState from "../components/ui/LoadingState.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import SectionCard from "../components/ui/SectionCard.jsx";
import StatusBadge from "../components/ui/StatusBadge.jsx";
import SummaryStatCard from "../components/ui/SummaryStatCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useNotifier } from "../context/NotificationContext.jsx";
import { tenantsService } from "../services/tenantsService.js";
import { formatDate } from "../utils/format.js";
import { t, translateEnum } from "../utils/i18n.js";

const getInitials = (fullName) =>
  fullName
    ?.split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "T";

export default function TenantsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language } = useLanguage();
  const { showError, showSuccess } = useNotifier();
  const [tenants, setTenants] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [tenantToDelete, setTenantToDelete] = useState(null);
  const [error, setError] = useState("");

  const metaLabelClass =
    language === "km"
      ? "text-sm font-semibold text-ink-500"
      : "text-xs font-semibold uppercase tracking-[0.18em] text-ink-500";

  const loadTenants = async ({ preserveView = false } = {}) => {
    if (!preserveView) {
      setLoading(true);
    }
    setError("");

    try {
      const data = await tenantsService.list({ search: search || undefined });
      setTenants(data);
      setLoadedOnce(true);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, { en: "Unable to load tenants", km: "មិនអាចផ្ទុកអ្នកជួលបានទេ" })
      );
    } finally {
      if (!preserveView) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadTenants({ preserveView: loadedOnce });
  }, [search]);

  const openDeleteDialog = (tenant) => {
    setTenantToDelete(tenant);
  };

  const closeDeleteDialog = () => {
    if (deleteSubmitting) {
      return;
    }

    setTenantToDelete(null);
  };

  const handleDelete = async () => {
    if (!tenantToDelete) {
      return;
    }

    setDeleteSubmitting(true);

    try {
      await tenantsService.remove(tenantToDelete.id);
      setTenantToDelete(null);
      await loadTenants({ preserveView: loadedOnce });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, { en: "Unable to delete tenant", km: "មិនអាចលុបអ្នកជួលបានទេ។" })
      );
    } finally {
      setDeleteSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState label={t(language, { en: "Loading tenants...", km: "កំពុងផ្ទុកអ្នកជួល..." })} />;
  }

  if (error && !loadedOnce) {
    return <ErrorState message={error} onRetry={loadTenants} />;
  }

  const totalTenants = tenants.length;
  const assignedRooms = tenants.filter((tenant) => tenant.room_number).length;
  const activeContracts = tenants.filter((tenant) => tenant.active_contract_id).length;
  const waitingAssignment = tenants.filter((tenant) => !tenant.room_number).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(language, { en: "Tenants", km: "អ្នកជួល" })}
        subtitle={t(language, {
          en: "Review tenant records, contact details, and current room assignments.",
          km: "ពិនិត្យកំណត់ត្រាអ្នកជួល ព័ត៌មានទំនាក់ទំនង និងបន្ទប់ដែលបានកំណត់បច្ចុប្បន្ន។"
        })}
        actions={[
          <Link
            key="new-tenant"
            to="/tenants/new"
            className="rounded-2xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-600"
          >
            {t(language, { en: "Add Tenant", km: "បន្ថែមអ្នកជួល" })}
          </Link>
        ]}
      />

      {error ? <div className="app-flash-error rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryStatCard
          label={t(language, { en: "Total Tenants", km: "អ្នកជួលសរុប" })}
          value={totalTenants}
          hint={t(language, { en: "All tenant profiles", km: "ប្រវត្តិរូបអ្នកជួលទាំងអស់" })}
        />
        <SummaryStatCard
          label={t(language, { en: "Assigned Rooms", km: "បន្ទប់ដែលបានកំណត់" })}
          value={assignedRooms}
          hint={t(language, { en: "Tenants with active room info", km: "អ្នកជួលដែលមានព័ត៌មានបន្ទប់" })}
          tone="bg-sky-50"
        />
        <SummaryStatCard
          label={t(language, { en: "Active Contracts", km: "កិច្ចសន្យាសកម្ម" })}
          value={activeContracts}
          hint={t(language, { en: "Currently under contract", km: "កំពុងស្ថិតក្រោមកិច្ចសន្យា" })}
          tone="bg-emerald-50"
        />
        <SummaryStatCard
          label={t(language, { en: "Waiting Assignment", km: "មិនទាន់កំណត់បន្ទប់" })}
          value={waitingAssignment}
          hint={t(language, { en: "No room linked yet", km: "មិនទាន់ភ្ជាប់បន្ទប់នៅឡើយ" })}
          tone="bg-amber-50"
        />
      </div>

      <SectionCard
        title={t(language, { en: "Search", km: "ស្វែងរក" })}
        subtitle={t(language, {
          en: "Search by tenant name or phone number.",
          km: "ស្វែងរកតាមឈ្មោះអ្នកជួល ឬលេខទូរស័ព្ទ។"
        })}
      >
        <FormField
          label={t(language, { en: "Tenant name or phone", km: "ឈ្មោះអ្នកជួល ឬលេខទូរស័ព្ទ" })}
          name="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t(language, { en: "Sokha or 012...", km: "សុខា ឬ 012..." })}
        />
      </SectionCard>

      <SectionCard
        title={t(language, { en: "Tenant List", km: "បញ្ជីអ្នកជួល" })}
        subtitle={t(language, {
          en: "A cleaner view of profile details, room assignment, and contract status.",
          km: "ទិដ្ឋភាពស្អាតជាងមុនសម្រាប់ព័ត៌មានផ្ទាល់ខ្លួន បន្ទប់ និងស្ថានភាពកិច្ចសន្យា។"
        })}
      >
        {tenants.length === 0 ? (
          <EmptyState
            title={t(language, { en: "No tenants found", km: "មិនមានអ្នកជួល" })}
            description={t(language, {
              en: "Try searching with a different keyword or add a new tenant.",
              km: "សូមសាកស្វែងរកដោយពាក្យផ្សេង ឬបន្ថែមអ្នកជួលថ្មី។"
            })}
          />
        ) : (
          <div className="app-table-shell overflow-hidden rounded-[28px] border border-sand-200 bg-white">
            <div className="overflow-x-auto">
              <table className="app-table min-w-full divide-y divide-sand-200">
                <thead className="bg-sand-50/80">
                  <tr>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Tenant", km: "អ្នកជួល" })}
                    </th>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Profile", km: "ព័ត៌មាន" })}
                    </th>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Move In", km: "ថ្ងៃចូលស្នាក់នៅ" })}
                    </th>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Room", km: "បន្ទប់" })}
                    </th>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Contract", km: "កិច្ចសន្យា" })}
                    </th>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Actions", km: "សកម្មភាព" })}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-200">
                  {tenants.map((row) => (
                    <tr key={row.id} className="app-table-row align-top transition hover:bg-sand-50/60">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="app-avatar-badge flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sand-100 text-sm font-semibold text-ink-900">
                            {getInitials(row.full_name)}
                          </div>
                          <div className="min-w-0">
                            <p
                              className="max-w-[14rem] font-semibold text-ink-900 [overflow-wrap:anywhere]"
                              title={row.full_name}
                            >
                              {row.full_name}
                            </p>
                            <p className="mt-1 truncate text-xs text-ink-500" title={row.phone || "-"}>
                              {row.phone || "-"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm text-ink-700">
                        <p>{translateEnum(language, row.gender)}</p>
                        <p className="mt-1 text-xs text-ink-500">{row.national_id || "-"}</p>
                      </td>
                      <td className="px-5 py-4 text-sm text-ink-700">{formatDate(row.move_in_date, language)}</td>
                      <td className="px-5 py-4 text-sm text-ink-700">
                        {row.room_number ? (
                          <span className="app-inline-chip rounded-full bg-sand-50 px-3 py-1 text-xs font-medium text-ink-700">
                            {row.room_number}
                          </span>
                        ) : (
                          <span className="text-ink-400">-</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        {row.active_contract_id ? <StatusBadge status="active" /> : <StatusBadge status="pending" />}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/tenants/${row.id}/edit`)}
                            className="rounded-xl border border-ink-200 px-3 py-2 text-xs font-medium text-ink-700 transition hover:bg-sand-50"
                          >
                            {t(language, { en: "Edit", km: "កែប្រែ" })}
                          </button>
                          {(user?.role === "admin" || user?.role === "staff") && (
                            <button
                              type="button"
                              onClick={() => openDeleteDialog(row)}
                              className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-50"
                            >
                              {t(language, { en: "Delete", km: "លុប" })}
                            </button>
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

      <ConfirmDialog
        open={Boolean(tenantToDelete)}
        title={t(language, { en: "Delete Tenant", km: "លុបអ្នកជួល" })}
        description={
          tenantToDelete
            ? t(language, {
                en: `Are you sure you want to delete ${tenantToDelete.full_name}? This action cannot be undone.`,
                km: `តើអ្នកពិតជាចង់លុប ${tenantToDelete.full_name} មែនទេ? សកម្មភាពនេះមិនអាចត្រឡប់វិញបានទេ។`
              })
            : ""
        }
        confirmLabel={t(language, { en: "Delete", km: "លុប" })}
        confirming={deleteSubmitting}
        intent="danger"
        onConfirm={handleDelete}
        onClose={closeDeleteDialog}
      />
    </div>
  );
}
