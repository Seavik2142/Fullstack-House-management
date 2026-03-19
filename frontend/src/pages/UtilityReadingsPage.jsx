import { useEffect, useState } from "react";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorState from "../components/ui/ErrorState.jsx";
import FormField from "../components/ui/FormField.jsx";
import LoadingState from "../components/ui/LoadingState.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import SectionCard from "../components/ui/SectionCard.jsx";
import SelectField from "../components/ui/SelectField.jsx";
import SummaryStatCard from "../components/ui/SummaryStatCard.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useNotifier } from "../context/NotificationContext.jsx";
import { roomsService } from "../services/roomsService.js";
import { settingsService } from "../services/settingsService.js";
import { utilitiesService } from "../services/utilitiesService.js";
import { formatCurrency, formatMonth, formatNumber } from "../utils/format.js";
import { t } from "../utils/i18n.js";

const currentMonth = new Date().toISOString().slice(0, 7);

const createDefaultForm = (billingMonth = currentMonth) => ({
  room_id: "",
  billing_month: billingMonth,
  previous_water_reading: "",
  current_water_reading: "",
  water_price_per_unit: "",
  previous_electricity_reading: "",
  current_electricity_reading: "",
  electricity_price_per_unit: ""
});

function UtilityTable({ columns, rows, emptyTitle, emptyDescription, metaLabelClass }) {
  if (!rows?.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="app-table-shell overflow-hidden rounded-[28px] border border-sand-200 bg-white">
      <div className="overflow-x-auto">
        <table className="app-table min-w-[760px] w-full table-fixed divide-y divide-sand-200">
          <thead className="bg-sand-50/90">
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
              <tr key={row.id || row.room_id || index} className="app-table-row align-top transition hover:bg-sand-50/60">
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

export default function UtilityReadingsPage() {
  const { language } = useLanguage();
  const { showError, showSuccess } = useNotifier();
  const [records, setRecords] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [currency, setCurrency] = useState("USD");
  const [utilityDefaults, setUtilityDefaults] = useState({
    water_price_per_unit: 0,
    electricity_price_per_unit: 0
  });
  const [filterMonth, setFilterMonth] = useState(currentMonth);
  const [form, setForm] = useState(() => createDefaultForm(currentMonth));
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const metaLabelClass =
    language === "km"
      ? "text-sm font-semibold text-ink-500"
      : "text-xs font-semibold uppercase tracking-[0.18em] text-ink-500";

  const loadUtilities = async ({ preserveView = false } = {}) => {
    if (!preserveView) {
      setLoading(true);
    }

    setError("");

    try {
      const [utilityData, roomData, settingsData] = await Promise.all([
        utilitiesService.list({ billing_month: filterMonth }),
        roomsService.list(),
        settingsService.getSettings()
      ]);

      setRecords(utilityData);
      setRooms(roomData);
      setCurrency(settingsData.default_currency || "USD");
      setUtilityDefaults({
        water_price_per_unit: settingsData.water_price_per_unit || 0,
        electricity_price_per_unit: settingsData.electricity_price_per_unit || 0
      });
      setLoadedOnce(true);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, {
            en: "Unable to load utility readings",
            km: "មិនអាចទាញទិន្នន័យកំណត់ត្រាទឹកភ្លើងបានទេ"
          })
      );
    } finally {
      if (!preserveView) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadUtilities({ preserveView: loadedOnce });
  }, [filterMonth]);

  useEffect(() => {
    if (!editingId) {
      setForm((current) => ({ ...current, billing_month: filterMonth }));
    }
  }, [filterMonth, editingId]);

  const resetForm = (billingMonth = filterMonth) => {
    setEditingId(null);
    setForm(createDefaultForm(billingMonth || currentMonth));
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleEdit = (record) => {
    setEditingId(record.id);
    setForm({
      room_id: String(record.room_id),
      billing_month: record.billing_month.slice(0, 7),
      previous_water_reading: String(record.previous_water_reading ?? ""),
      current_water_reading: String(record.current_water_reading ?? ""),
      water_price_per_unit: String(record.water_price_per_unit ?? ""),
      previous_electricity_reading: String(record.previous_electricity_reading ?? ""),
      current_electricity_reading: String(record.current_electricity_reading ?? ""),
      electricity_price_per_unit: String(record.electricity_price_per_unit ?? "")
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    if (
      Number(form.current_water_reading || 0) < Number(form.previous_water_reading || 0) ||
      Number(form.current_electricity_reading || 0) < Number(form.previous_electricity_reading || 0)
    ) {
      const errorMessage = t(language, {
        en: "Current readings must be greater than or equal to previous readings.",
        km: "លេខថ្មីត្រូវតែធំជាង ឬស្មើលេខមុន។"
      });
      setError(errorMessage);
      showError(errorMessage);
      setSubmitting(false);
      return;
    }

    const payload = {
      ...form,
      room_id: Number(form.room_id),
      current_water_reading: Number(form.current_water_reading),
      current_electricity_reading: Number(form.current_electricity_reading),
      previous_water_reading: form.previous_water_reading === "" ? undefined : Number(form.previous_water_reading),
      water_price_per_unit: form.water_price_per_unit === "" ? undefined : Number(form.water_price_per_unit),
      previous_electricity_reading:
        form.previous_electricity_reading === "" ? undefined : Number(form.previous_electricity_reading),
      electricity_price_per_unit:
        form.electricity_price_per_unit === "" ? undefined : Number(form.electricity_price_per_unit)
    };

    try {
      if (editingId) {
        await utilitiesService.update(editingId, payload);
      } else {
        await utilitiesService.create(payload);
      }

      showSuccess(
        t(language, {
          en: editingId ? "Utility reading updated successfully" : "Utility reading saved successfully",
          km: editingId ? "បានរក្សាទុកការកែប្រែកំណត់ត្រាទឹកភ្លើងដោយជោគជ័យ។" : "បានរក្សាទុកកំណត់ត្រាទឹកភ្លើងដោយជោគជ័យ។"
        })
      );
      resetForm(form.billing_month);
      await loadUtilities({ preserveView: loadedOnce });
    } catch (requestError) {
      const errorMessage =
        requestError.response?.data?.message ||
        t(language, {
          en: "Unable to save utility reading",
          km: "មិនអាចរក្សាទុកកំណត់ត្រាទឹកភ្លើងបានទេ។"
        });
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState label={t(language, { en: "Loading utilities...", km: "កំពុងទាញទិន្នន័យទឹកភ្លើង..." })} />;
  }

  if (error && !loadedOnce) {
    return <ErrorState message={error} onRetry={loadUtilities} />;
  }

  const totalWaterUsage = records.reduce((sum, row) => sum + Number(row.water_usage || 0), 0);
  const totalElectricityUsage = records.reduce((sum, row) => sum + Number(row.electricity_usage || 0), 0);
  const totalUtilityAmount = records.reduce(
    (sum, row) => sum + Number(row.water_total || 0) + Number(row.electricity_total || 0),
    0
  );

  const previewWaterUsage = Math.max(
    0,
    Number(form.current_water_reading || 0) - Number(form.previous_water_reading || 0)
  );
  const previewElectricityUsage = Math.max(
    0,
    Number(form.current_electricity_reading || 0) - Number(form.previous_electricity_reading || 0)
  );

  const effectiveWaterRate =
    form.water_price_per_unit === "" ? Number(utilityDefaults.water_price_per_unit || 0) : Number(form.water_price_per_unit || 0);
  const effectiveElectricityRate =
    form.electricity_price_per_unit === ""
      ? Number(utilityDefaults.electricity_price_per_unit || 0)
      : Number(form.electricity_price_per_unit || 0);

  const previewWaterTotal = previewWaterUsage * effectiveWaterRate;
  const previewElectricityTotal = previewElectricityUsage * effectiveElectricityRate;

  const utilityColumns = [
    {
      header: t(language, { en: "Room", km: "បន្ទប់" }),
      cellClassName: "w-[10rem] px-5 py-4 text-sm text-ink-700",
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink-900" title={row.room_number}>
            {row.room_number}
          </p>
          <p
            className="mt-1 truncate text-xs text-ink-500"
            title={`${row.building_block || t(language, { en: "No block", km: "មិនមានអគារ" })} • ${t(language, {
              en: "Floor",
              km: "ជាន់"
            })} ${row.floor ?? "-"}`}
          >
            {row.building_block || t(language, { en: "No block", km: "មិនមានអគារ" })} •{" "}
            {t(language, { en: "Floor", km: "ជាន់" })} {row.floor ?? "-"}
          </p>
        </div>
      )
    },
    {
      header: t(language, { en: "Billing", km: "ខែបង់" }),
      cellClassName: "w-[10rem] px-5 py-4 text-sm text-ink-700",
      render: (row) => (
        <div className="min-w-0">
          <p className="whitespace-nowrap font-medium text-ink-900">{formatMonth(row.billing_month, language)}</p>
          <p
            className="mt-1 truncate text-xs text-ink-500"
            title={`${t(language, { en: "Recorded by", km: "កត់ត្រាដោយ" })}: ${row.recorded_by_name || "-"}`}
          >
            {t(language, { en: "Recorded by", km: "កត់ត្រាដោយ" })}: {row.recorded_by_name || "-"}
          </p>
        </div>
      )
    },
    {
      header: t(language, { en: "Water", km: "ទឹក" }),
      cellClassName: "w-[11rem] px-5 py-4 text-sm text-ink-700",
      render: (row) => (
        <div className="min-w-0">
          <p className="whitespace-nowrap font-medium text-ink-900">
            {formatNumber(row.previous_water_reading, language)} → {formatNumber(row.current_water_reading, language)}
          </p>
          <p
            className="mt-1 truncate text-xs text-ink-500"
            title={`${t(language, { en: "Usage", km: "ប្រើប្រាស់" })}: ${formatNumber(row.water_usage, language)} • ${formatCurrency(
              row.water_total,
              currency,
              language
            )}`}
          >
            {t(language, { en: "Usage", km: "ប្រើប្រាស់" })}: {formatNumber(row.water_usage, language)} •{" "}
            {formatCurrency(row.water_total, currency, language)}
          </p>
        </div>
      )
    },
    {
      header: t(language, { en: "Electricity", km: "ភ្លើង" }),
      cellClassName: "w-[11rem] px-5 py-4 text-sm text-ink-700",
      render: (row) => (
        <div className="min-w-0">
          <p className="whitespace-nowrap font-medium text-ink-900">
            {formatNumber(row.previous_electricity_reading, language)} →{" "}
            {formatNumber(row.current_electricity_reading, language)}
          </p>
          <p
            className="mt-1 truncate text-xs text-ink-500"
            title={`${t(language, { en: "Usage", km: "ប្រើប្រាស់" })}: ${formatNumber(
              row.electricity_usage,
              language
            )} • ${formatCurrency(row.electricity_total, currency, language)}`}
          >
            {t(language, { en: "Usage", km: "ប្រើប្រាស់" })}: {formatNumber(row.electricity_usage, language)} •{" "}
            {formatCurrency(row.electricity_total, currency, language)}
          </p>
        </div>
      )
    },
    {
      header: t(language, { en: "Actions", km: "សកម្មភាព" }),
      cellClassName: "w-[7rem] px-5 py-4 text-sm text-ink-700",
      render: (row) => (
        <button
          type="button"
          onClick={() => handleEdit(row)}
          className="rounded-xl border border-ink-200 px-3 py-2 text-xs font-medium leading-tight text-ink-700 transition hover:bg-sand-50"
        >
          {t(language, { en: "Edit", km: "កែប្រែ" })}
        </button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(language, { en: "Utility Readings", km: "កត់ត្រាកុងទ័រ" })}
        subtitle={t(language, {
          en: "Record monthly water and electricity readings for each room.",
          km: "កត់ត្រាលេខទឹក និងភ្លើងប្រចាំខែសម្រាប់បន្ទប់នីមួយៗ"
        })}
      />

      {error ? <div className="app-flash-error rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryStatCard
          label={t(language, { en: "This Month", km: "ខែនេះ" })}
          value={records.length}
          hint={formatMonth(filterMonth, language)}
        />
        <SummaryStatCard
          label={t(language, { en: "Water Units", km: "ទឹកសរុប" })}
          value={formatNumber(totalWaterUsage, language)}
          hint={t(language, { en: "Water usage", km: "ឯកតាទឹកប្រើ" })}
          tone="bg-sky-50"
        />
        <SummaryStatCard
          label={t(language, { en: "Electric Units", km: "ភ្លើងសរុប" })}
          value={formatNumber(totalElectricityUsage, language)}
          hint={t(language, { en: "Electric usage", km: "ឯកតាភ្លើងប្រើ" })}
          tone="bg-amber-50"
        />
        <SummaryStatCard
          label={t(language, { en: "Utility Total", km: "ប្រាក់សរុប" })}
          value={formatCurrency(totalUtilityAmount, currency, language)}
          hint={t(language, { en: "Water + electric", km: "ទឹក និងភ្លើង" })}
          tone="bg-brand-50"
        />
      </div>

      <SectionCard
        title={
          editingId
            ? t(language, { en: "Edit Reading", km: "កែប្រែកំណត់ត្រា" })
            : t(language, { en: "Record Reading", km: "បញ្ចូលកំណត់ត្រា" })
        }
        subtitle={t(language, {
          en: "Choose a room, set the billing month, then enter the latest meter values.",
          km: "ជ្រើសបន្ទប់ និងខែបង់ បន្ទាប់មកបញ្ចូលលេខមុន និងលេខថ្មី"
        })}
      >
        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)]">
            <div className="grid gap-4 md:grid-cols-2">
              <SelectField
                label={t(language, { en: "Room", km: "បន្ទប់" })}
                name="room_id"
                value={form.room_id}
                onChange={handleChange}
                options={rooms.map((room) => ({ value: room.id, label: room.room_number }))}
                required
              />
              <FormField
                label={t(language, { en: "Billing Month", km: "ខែបង់" })}
                name="billing_month"
                type="month"
                value={form.billing_month}
                onChange={handleChange}
                required
              />
            </div>

            <div className="app-soft-panel rounded-[24px] border border-sand-200 bg-sand-50 px-4 py-4">
              <p className={metaLabelClass}>{t(language, { en: "Quick Summary", km: "សង្ខេបរហ័ស" })}</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="app-soft-card rounded-2xl bg-white px-4 py-3">
                  <p className="text-xs font-medium text-ink-500">{t(language, { en: "Water Rate", km: "ថ្លៃទឹក" })}</p>
                  <p className="mt-2 text-xl font-semibold text-ink-900">
                    {formatCurrency(utilityDefaults.water_price_per_unit, currency, language)}
                  </p>
                </div>
                <div className="app-soft-card rounded-2xl bg-white px-4 py-3">
                  <p className="text-xs font-medium text-ink-500">
                    {t(language, { en: "Electric Rate", km: "ថ្លៃភ្លើង" })}
                  </p>
                  <p className="mt-2 text-xl font-semibold text-ink-900">
                    {formatCurrency(utilityDefaults.electricity_price_per_unit, currency, language)}
                  </p>
                </div>
                <div className="app-soft-card rounded-2xl bg-white px-4 py-3">
                  <p className="text-xs font-medium text-ink-500">{t(language, { en: "Water Preview", km: "ទឹកគណនា" })}</p>
                  <div className="mt-2 flex items-end justify-between gap-3">
                    <p className="text-xl font-semibold text-ink-900">{formatNumber(previewWaterUsage, language)}</p>
                    <p className="text-sm text-ink-500">{formatCurrency(previewWaterTotal, currency, language)}</p>
                  </div>
                </div>
                <div className="app-soft-card rounded-2xl bg-white px-4 py-3">
                  <p className="text-xs font-medium text-ink-500">{t(language, { en: "Electric Preview", km: "ភ្លើងគណនា" })}</p>
                  <div className="mt-2 flex items-end justify-between gap-3">
                    <p className="text-xl font-semibold text-ink-900">
                      {formatNumber(previewElectricityUsage, language)}
                    </p>
                    <p className="text-sm text-ink-500">
                      {formatCurrency(previewElectricityTotal, currency, language)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <div className="app-soft-surface rounded-[28px] border border-sand-200 bg-white p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold text-ink-900">{t(language, { en: "Water Meter", km: "កុងទ័រទឹក" })}</h3>
                  <p className="mt-1 text-sm text-ink-500">
                    {t(language, { en: "Fill in the water meter values.", km: "បញ្ចូលលេខមុន និងលេខថ្មីសម្រាប់ទឹក" })}
                  </p>
                </div>
                <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-medium text-sky-700">
                  {t(language, { en: "Water", km: "ទឹក" })}
                </span>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-3">
                <FormField
                  label={t(language, { en: "Previous", km: "លេខមុន" })}
                  name="previous_water_reading"
                  type="number"
                  value={form.previous_water_reading}
                  onChange={handleChange}
                />
                <FormField
                  label={t(language, { en: "Current", km: "លេខថ្មី" })}
                  name="current_water_reading"
                  type="number"
                  value={form.current_water_reading}
                  onChange={handleChange}
                  required
                />
                <FormField
                  label={t(language, { en: "Rate / Unit", km: "តម្លៃ / ឯកតា" })}
                  name="water_price_per_unit"
                  type="number"
                  value={form.water_price_per_unit}
                  onChange={handleChange}
                />
              </div>

              <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl bg-sky-50 px-4 py-3">
                <div>
                  <p className="text-xs font-medium text-sky-700">{t(language, { en: "Usage", km: "ប្រើប្រាស់" })}</p>
                  <p className="mt-1 text-2xl font-semibold text-ink-900">{formatNumber(previewWaterUsage, language)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium text-sky-700">{t(language, { en: "Estimated Total", km: "សរុបប្រហែល" })}</p>
                  <p className="mt-1 text-lg font-semibold text-ink-900">
                    {formatCurrency(previewWaterTotal, currency, language)}
                  </p>
                </div>
              </div>
            </div>

            <div className="app-soft-surface rounded-[28px] border border-sand-200 bg-white p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold text-ink-900">
                    {t(language, { en: "Electric Meter", km: "កុងទ័រភ្លើង" })}
                  </h3>
                  <p className="mt-1 text-sm text-ink-500">
                    {t(language, { en: "Fill in the electricity meter values.", km: "បញ្ចូលលេខមុន និងលេខថ្មីសម្រាប់ភ្លើង" })}
                  </p>
                </div>
                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                  {t(language, { en: "Electricity", km: "ភ្លើង" })}
                </span>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-3">
                <FormField
                  label={t(language, { en: "Previous", km: "លេខមុន" })}
                  name="previous_electricity_reading"
                  type="number"
                  value={form.previous_electricity_reading}
                  onChange={handleChange}
                />
                <FormField
                  label={t(language, { en: "Current", km: "លេខថ្មី" })}
                  name="current_electricity_reading"
                  type="number"
                  value={form.current_electricity_reading}
                  onChange={handleChange}
                  required
                />
                <FormField
                  label={t(language, { en: "Rate / Unit", km: "តម្លៃ / ឯកតា" })}
                  name="electricity_price_per_unit"
                  type="number"
                  value={form.electricity_price_per_unit}
                  onChange={handleChange}
                />
              </div>

              <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl bg-amber-50 px-4 py-3">
                <div>
                  <p className="text-xs font-medium text-amber-700">{t(language, { en: "Usage", km: "ប្រើប្រាស់" })}</p>
                  <p className="mt-1 text-2xl font-semibold text-ink-900">
                    {formatNumber(previewElectricityUsage, language)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium text-amber-700">{t(language, { en: "Estimated Total", km: "សរុបប្រហែល" })}</p>
                  <p className="mt-1 text-lg font-semibold text-ink-900">
                    {formatCurrency(previewElectricityTotal, currency, language)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="app-note-surface rounded-2xl bg-sand-50 px-4 py-3 text-sm leading-7 text-ink-500">
            {t(language, {
              en: "Leave the rate fields blank if you want to use the default prices from settings.",
              km: "បើចង់ប្រើតម្លៃដើមពីការកំណត់ សូមទុកវាលតម្លៃឲ្យទទេ"
            })}
          </div>

          <div className="flex justify-end gap-3">
            {editingId ? (
              <button
                type="button"
                onClick={() => resetForm()}
                className="rounded-2xl border border-ink-200 px-4 py-3 text-sm font-medium leading-tight text-ink-700 transition hover:bg-sand-50"
              >
                {t(language, { en: "Cancel", km: "បោះបង់" })}
              </button>
            ) : null}
            <button
              type="submit"
              disabled={submitting}
              className="rounded-2xl bg-brand-500 px-5 py-3 text-sm font-semibold leading-tight text-white transition hover:bg-brand-600 disabled:opacity-70"
            >
              {submitting
                ? t(language, { en: "Saving...", km: "កំពុងរក្សាទុក..." })
                : editingId
                  ? t(language, { en: "Update Reading", km: "រក្សាទុកការកែប្រែ" })
                  : t(language, { en: "Save Reading", km: "រក្សាទុកកំណត់ត្រា" })}
            </button>
          </div>
        </form>
      </SectionCard>

      <SectionCard
        title={t(language, { en: "Monthly Records", km: "កំណត់ត្រាប្រចាំខែ" })}
        subtitle={t(language, {
          en: "Review the readings for the selected month and edit any record when needed.",
          km: "មើលកំណត់ត្រាក្នុងខែដែលបានជ្រើស ហើយកែប្រែបានពេលចាំបាច់"
        })}
        actions={
          <div className="w-full sm:w-56">
            <FormField
              label={t(language, { en: "Month Filter", km: "តម្រងខែ" })}
              name="filterMonth"
              type="month"
              value={filterMonth}
              onChange={(event) => setFilterMonth(event.target.value)}
            />
          </div>
        }
      >
        <UtilityTable
          rows={records}
          columns={utilityColumns}
          metaLabelClass={metaLabelClass}
          emptyTitle={t(language, { en: "No utility readings found", km: "មិនមានកំណត់ត្រាទឹកភ្លើង" })}
          emptyDescription={t(language, {
            en: "Create the first record for this month to start utility billing.",
            km: "សូមបង្កើតកំណត់ត្រាដំបូងសម្រាប់ខែនេះ ដើម្បីចាប់ផ្តើមគណនាទឹកភ្លើង"
          })}
        />
      </SectionCard>
    </div>
  );
}
