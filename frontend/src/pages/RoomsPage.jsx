import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ConfirmDialog from "../components/ui/ConfirmDialog.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorState from "../components/ui/ErrorState.jsx";
import FormField from "../components/ui/FormField.jsx";
import LoadingState from "../components/ui/LoadingState.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import SectionCard from "../components/ui/SectionCard.jsx";
import SelectField from "../components/ui/SelectField.jsx";
import StatusBadge from "../components/ui/StatusBadge.jsx";
import SummaryStatCard from "../components/ui/SummaryStatCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useNotifier } from "../context/NotificationContext.jsx";
import { roomsService } from "../services/roomsService.js";
import { settingsService } from "../services/settingsService.js";
import { roomStatuses } from "../utils/constants.js";
import { formatCurrency } from "../utils/format.js";
import { buildEnumOptions, t } from "../utils/i18n.js";

export default function RoomsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language } = useLanguage();
  const { showError, showSuccess } = useNotifier();
  const [rooms, setRooms] = useState([]);
  const [currency, setCurrency] = useState("USD");
  const [filters, setFilters] = useState({ search: "", status: "", floor: "" });
  const [loading, setLoading] = useState(true);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [roomToDelete, setRoomToDelete] = useState(null);
  const [error, setError] = useState("");

  const metaLabelClass =
    language === "km"
      ? "text-sm font-semibold text-ink-500"
      : "text-xs font-semibold uppercase tracking-[0.18em] text-ink-500";

  const loadRooms = async ({ preserveView = false } = {}) => {
    if (!preserveView) {
      setLoading(true);
    }
    setError("");

    try {
      const [roomsData, settingsData] = await Promise.all([
        roomsService.list({
          search: filters.search || undefined,
          status: filters.status || undefined,
          floor: filters.floor || undefined
        }),
        settingsService.getSettings()
      ]);
      setRooms(roomsData);
      setCurrency(settingsData.default_currency);
      setLoadedOnce(true);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, { en: "Unable to load rooms", km: "មិនអាចផ្ទុកបន្ទប់បានទេ" })
      );
    } finally {
      if (!preserveView) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadRooms({ preserveView: loadedOnce });
  }, [filters.search, filters.status, filters.floor]);

  const openDeleteDialog = (room) => {
    setRoomToDelete(room);
  };

  const closeDeleteDialog = () => {
    if (deleteSubmitting) {
      return;
    }

    setRoomToDelete(null);
  };

  const handleDelete = async () => {
    if (!roomToDelete) {
      return;
    }

    setDeleteSubmitting(true);

    try {
      await roomsService.remove(roomToDelete.id);
      setRoomToDelete(null);
      await loadRooms({ preserveView: loadedOnce });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, { en: "Unable to delete room", km: "មិនអាចលុបបន្ទប់បានទេ។" })
      );
    } finally {
      setDeleteSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState label={t(language, { en: "Loading rooms...", km: "កំពុងផ្ទុកបន្ទប់..." })} />;
  }

  if (error && !loadedOnce) {
    return <ErrorState message={error} onRetry={loadRooms} />;
  }

  const totalRooms = rooms.length;
  const availableRooms = rooms.filter((room) => room.status === "available").length;
  const occupiedRooms = rooms.filter((room) => room.status === "occupied").length;
  const attentionRooms = rooms.filter((room) => ["reserved", "maintenance"].includes(room.status)).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(language, { en: "Rooms", km: "បន្ទប់" })}
        subtitle={t(language, {
          en: "Search, review, and manage room inventory with a clearer operational view.",
          km: "ស្វែងរក ពិនិត្យ និងគ្រប់គ្រងបញ្ជីបន្ទប់ជាមួយទិដ្ឋភាពប្រតិបត្តិការដែលច្បាស់ជាងមុន។"
        })}
        actions={
          user?.role === "admin"
            ? [
                <Link
                  key="create-room"
                  to="/rooms/new"
                  className="rounded-2xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-600"
                >
                  {t(language, { en: "Add Room", km: "បន្ថែមបន្ទប់" })}
                </Link>
              ]
            : null
        }
      />

      {error ? <div className="app-flash-error rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryStatCard
          label={t(language, { en: "Total Rooms", km: "បន្ទប់សរុប" })}
          value={totalRooms}
          hint={t(language, { en: "All recorded rooms", km: "បន្ទប់ទាំងអស់ក្នុងប្រព័ន្ធ" })}
        />
        <SummaryStatCard
          label={t(language, { en: "Available", km: "ទំនេរ" })}
          value={availableRooms}
          hint={t(language, { en: "Ready for a new tenant", km: "អាចដាក់អ្នកជួលថ្មីបាន" })}
          tone="bg-emerald-50"
        />
        <SummaryStatCard
          label={t(language, { en: "Occupied", km: "កំពុងជួល" })}
          value={occupiedRooms}
          hint={t(language, { en: "Currently active rooms", km: "បន្ទប់ដែលកំពុងប្រើប្រាស់" })}
          tone="bg-sky-50"
        />
        <SummaryStatCard
          label={t(language, { en: "Needs Attention", km: "ត្រូវតាមដាន" })}
          value={attentionRooms}
          hint={t(language, { en: "Reserved or under maintenance", km: "បានកក់ទុក ឬកំពុងជួសជុល" })}
          tone="bg-amber-50"
        />
      </div>

      <SectionCard
        title={t(language, { en: "Filters", km: "តម្រង" })}
        subtitle={t(language, {
          en: "Refine the room list by number, status, or floor.",
          km: "ច្រោះបញ្ជីបន្ទប់តាមលេខបន្ទប់ ស្ថានភាព ឬជាន់។"
        })}
      >
        <div className="grid gap-4 md:grid-cols-3">
          <FormField
            label={t(language, { en: "Search room", km: "ស្វែងរកបន្ទប់" })}
            name="search"
            value={filters.search}
            onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
            placeholder="A101"
          />
          <SelectField
            label={t(language, { en: "Status", km: "ស្ថានភាព" })}
            name="status"
            value={filters.status}
            onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}
            options={buildEnumOptions(language, roomStatuses)}
          />
          <FormField
            label={t(language, { en: "Floor", km: "ជាន់" })}
            name="floor"
            type="number"
            value={filters.floor}
            onChange={(event) => setFilters((current) => ({ ...current, floor: event.target.value }))}
          />
        </div>
      </SectionCard>

      <SectionCard
        title={t(language, { en: "Room List", km: "បញ្ជីបន្ទប់" })}
        subtitle={t(language, {
          en: "See room profile, current status, rent, and assigned tenant at a glance.",
          km: "មើលព័ត៌មានបន្ទប់ ស្ថានភាពបច្ចុប្បន្ន ថ្លៃជួល និងអ្នកជួលដែលបានកំណត់ក្នុងមួយភ្លែត។"
        })}
      >
        {rooms.length === 0 ? (
          <EmptyState
            title={t(language, { en: "No rooms found", km: "មិនមានបន្ទប់" })}
            description={t(language, {
              en: "Try adjusting the filters or create a new room.",
              km: "សូមកែតម្រូវតម្រង ឬបង្កើតបន្ទប់ថ្មីមួយ។"
            })}
          />
        ) : (
          <div className="app-table-shell overflow-hidden rounded-[28px] border border-sand-200 bg-white">
            <div className="overflow-x-auto">
              <table className="app-table min-w-full divide-y divide-sand-200">
                <thead className="bg-sand-50/80">
                  <tr>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Room", km: "បន្ទប់" })}
                    </th>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Pricing", km: "តម្លៃ" })}
                    </th>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Status", km: "ស្ថានភាព" })}
                    </th>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Tenant", km: "អ្នកជួល" })}
                    </th>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Actions", km: "សកម្មភាព" })}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-200">
                  {rooms.map((row) => (
                    <tr key={row.id} className="app-table-row align-top transition hover:bg-sand-50/60">
                      <td className="px-5 py-4">
                        <div>
                          <p className="font-semibold text-ink-900">{row.room_number}</p>
                          <p className="mt-1 text-sm text-ink-500">
                            {row.building_block || t(language, { en: "No block", km: "គ្មានអគារ" })} •{" "}
                            {t(language, { en: "Floor", km: "ជាន់" })} {row.floor ?? "-"}
                          </p>
                          <p className="mt-2 text-xs text-ink-500">{row.room_type || "-"}</p>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm text-ink-700">
                        <p className="font-semibold text-ink-900">
                          {formatCurrency(row.rent_price, currency, language)}
                        </p>
                        <p className="mt-1 text-xs text-ink-500">
                          {t(language, { en: "Deposit", km: "កក់" })}:{" "}
                          {formatCurrency(row.deposit_amount, currency, language)}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="px-5 py-4 text-sm text-ink-700">
                        {row.tenant_name ? (
                          <div>
                            <p className="font-medium text-ink-900">{row.tenant_name}</p>
                            <p className="mt-1 text-xs text-ink-500">
                              {t(language, { en: "Assigned room", km: "បន្ទប់ដែលបានកំណត់" })}
                            </p>
                          </div>
                        ) : (
                          <span className="text-ink-400">-</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          {user?.role === "admin" ? (
                            <>
                              <button
                                type="button"
                                onClick={() => navigate(`/rooms/${row.id}/edit`)}
                                className="rounded-xl border border-ink-200 px-3 py-2 text-xs font-medium text-ink-700 transition hover:bg-sand-50"
                              >
                                {t(language, { en: "Edit", km: "កែប្រែ" })}
                              </button>
                              <button
                                type="button"
                                onClick={() => openDeleteDialog(row)}
                                className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-50"
                              >
                                {t(language, { en: "Delete", km: "លុប" })}
                              </button>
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

      <ConfirmDialog
        open={Boolean(roomToDelete)}
        title={t(language, { en: "Delete Room", km: "លុបបន្ទប់" })}
        description={
          roomToDelete
            ? t(language, {
                en: `Are you sure you want to delete room ${roomToDelete.room_number}? This action cannot be undone.`,
                km: `តើអ្នកពិតជាចង់លុបបន្ទប់ ${roomToDelete.room_number} មែនទេ? សកម្មភាពនេះមិនអាចត្រឡប់វិញបានទេ។`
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
