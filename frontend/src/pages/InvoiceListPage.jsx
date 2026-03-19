import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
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
import { useLanguage } from "../context/LanguageContext.jsx";
import { useNotifier } from "../context/NotificationContext.jsx";
import { contractsService } from "../services/contractsService.js";
import { invoicesService } from "../services/invoicesService.js";
import { settingsService } from "../services/settingsService.js";
import { invoiceStatuses } from "../utils/constants.js";
import { formatCurrency, formatMonth } from "../utils/format.js";
import { buildEnumOptions, t } from "../utils/i18n.js";

const currentMonth = new Date().toISOString().slice(0, 7);

const getCompactContractLabel = (contract) => {
  const tenantName = contract.tenant_name || "";

  if (tenantName.length <= 24) {
    return `${contract.room_number} - ${tenantName}`;
  }

  return `${contract.room_number} - ${tenantName.slice(0, 24)}...`;
};

export default function InvoiceListPage() {
  const { language } = useLanguage();
  const { showError, showSuccess } = useNotifier();
  const [invoices, setInvoices] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [currency, setCurrency] = useState("USD");
  const [filters, setFilters] = useState({ status: "", billing_month: currentMonth });
  const [createForm, setCreateForm] = useState({
    contract_id: "",
    billing_month: currentMonth,
    other_amount: "",
    discount_amount: "",
    penalty_amount: "",
    due_date: ""
  });
  const [generateForm, setGenerateForm] = useState({
    billing_month: currentMonth,
    due_date: ""
  });
  const [loading, setLoading] = useState(true);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [generateSubmitting, setGenerateSubmitting] = useState(false);
  const [cancelSubmitting, setCancelSubmitting] = useState(false);
  const [invoiceToCancel, setInvoiceToCancel] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const metaLabelClass =
    language === "km"
      ? "text-sm font-semibold text-ink-500"
      : "text-xs font-semibold uppercase tracking-[0.18em] text-ink-500";

  const loadInvoices = async ({ preserveView = false } = {}) => {
    if (!preserveView) {
      setLoading(true);
    }
    setError("");

    try {
      const [invoiceData, contractData, settingsData] = await Promise.all([
        invoicesService.list({
          status: filters.status || undefined,
          billing_month: filters.billing_month || undefined
        }),
        contractsService.list({ status: "active" }),
        settingsService.getSettings()
      ]);
      setInvoices(invoiceData);
      setContracts(contractData);
      setCurrency(settingsData.default_currency);
      setLoadedOnce(true);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, { en: "Unable to load invoices", km: "មិនអាចទាញយកវិក្កយបត្របានទេ។" })
      );
    } finally {
      if (!preserveView) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadInvoices({ preserveView: loadedOnce });
  }, [filters.status, filters.billing_month]);

  useEffect(() => {
    if (message) {
      showSuccess(message);
    }
  }, [message, showSuccess]);

  useEffect(() => {
    if (error) {
      showError(error);
    }
  }, [error, showError]);

  const handleCreateInvoice = async (event) => {
    event.preventDefault();
    setCreateSubmitting(true);
    setError("");
    setMessage("");

    try {
      await invoicesService.create({
        contract_id: Number(createForm.contract_id),
        billing_month: createForm.billing_month,
        other_amount: Number(createForm.other_amount || 0),
        discount_amount: Number(createForm.discount_amount || 0),
        penalty_amount: Number(createForm.penalty_amount || 0),
        due_date: createForm.due_date || undefined
      });
      setMessage(t(language, { en: "Invoice created successfully", km: "បានបង្កើតវិក្កយបត្រដោយជោគជ័យ។" }));
      setCreateForm({
        contract_id: "",
        billing_month: currentMonth,
        other_amount: "",
        discount_amount: "",
        penalty_amount: "",
        due_date: ""
      });
      await loadInvoices({ preserveView: loadedOnce });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, { en: "Unable to create invoice", km: "មិនអាចបង្កើតវិក្កយបត្របានទេ។" })
      );
    } finally {
      setCreateSubmitting(false);
    }
  };

  const handleGenerateMonthly = async (event) => {
    event.preventDefault();
    setGenerateSubmitting(true);
    setError("");
    setMessage("");

    try {
      const response = await invoicesService.generateMonthly({
        billing_month: generateForm.billing_month,
        due_date: generateForm.due_date || undefined
      });
      setMessage(
        t(language, {
          en: `Generated ${response.generated_count} invoice(s).`,
          km: `បានបង្កើតវិក្កយបត្រ ${response.generated_count} សន្លឹកដោយជោគជ័យ។`
        })
      );
      await loadInvoices({ preserveView: loadedOnce });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, { en: "Unable to generate monthly invoices", km: "មិនអាចបង្កើតវិក្កយបត្រប្រចាំខែបានទេ។" })
      );
    } finally {
      setGenerateSubmitting(false);
    }
  };

  const openCancelDialog = (invoice) => {
    setInvoiceToCancel(invoice);
  };

  const closeCancelDialog = () => {
    if (cancelSubmitting) {
      return;
    }

    setInvoiceToCancel(null);
  };

  const cancelInvoice = async () => {
    if (!invoiceToCancel) {
      return;
    }

    setCancelSubmitting(true);

    try {
      await invoicesService.updateStatus(invoiceToCancel.id, { invoice_status: "cancelled" });
      setInvoiceToCancel(null);
      await loadInvoices({ preserveView: loadedOnce });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, { en: "Unable to cancel invoice", km: "មិនអាចបោះបង់វិក្កយបត្របានទេ។" })
      );
    } finally {
      setCancelSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState label={t(language, { en: "Loading invoices...", km: "កំពុងផ្ទុកវិក្កយបត្រ..." })} />;
  }

  if (error && !loadedOnce) {
    return <ErrorState message={error} onRetry={loadInvoices} />;
  }

  const paidInvoices = invoices.filter((invoice) => invoice.invoice_status === "paid").length;
  const openInvoices = invoices.filter((invoice) => ["unpaid", "partial"].includes(invoice.invoice_status)).length;
  const outstandingBalance = invoices.reduce((sum, invoice) => sum + Number(invoice.balance_due || 0), 0);
  const totalBilled = invoices.reduce((sum, invoice) => sum + Number(invoice.total_amount || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(language, { en: "Invoices", km: "វិក្កយបត្រ" })}
        subtitle={t(language, {
          en: "Create monthly rent invoices, monitor balances, and keep billing operations organized.",
          km: "បង្កើតវិក្កយបត្រប្រចាំខែ តាមដានសមតុល្យ និងរៀបចំការងារចេញវិក្កយបត្រឲ្យមានរបៀបរៀបរយ។"
        })}
      />

      {message ? <div className="app-flash-success rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div> : null}
      {error ? <div className="app-flash-error rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryStatCard
          label={t(language, { en: "Invoices This View", km: "វិក្កយបត្រនៅក្នុងទិដ្ឋភាពនេះ" })}
          value={invoices.length}
          hint={t(language, { en: "Filtered invoice records", km: "វិក្កយបត្រដែលត្រូវនឹងតម្រង" })}
        />
        <SummaryStatCard
          label={t(language, { en: "Paid", km: "បានបង់" })}
          value={paidInvoices}
          hint={t(language, { en: "Invoices fully settled", km: "វិក្កយបត្រដែលបានបង់រួចរាល់" })}
          tone="bg-emerald-50"
        />
        <SummaryStatCard
          label={t(language, { en: "Open", km: "នៅបើក" })}
          value={openInvoices}
          hint={t(language, { en: "Unpaid or partially paid", km: "មិនទាន់បង់ ឬបង់ខ្លះ" })}
          tone="bg-amber-50"
        />
        <SummaryStatCard
          label={t(language, { en: "Outstanding", km: "សមតុល្យនៅសល់" })}
          value={formatCurrency(outstandingBalance, currency, language)}
          hint={t(language, { en: "Remaining balance to collect", km: "ចំនួនទឹកប្រាក់ដែលនៅត្រូវប្រមូល" })}
          tone="bg-sky-50"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <SectionCard
          title={t(language, { en: "Create Invoice", km: "បង្កើតវិក្កយបត្រ" })}
          subtitle={t(language, {
            en: "Build one invoice manually for a selected active contract.",
            km: "បង្កើតវិក្កយបត្រមួយដោយដៃ សម្រាប់កិច្ចសន្យាសកម្មដែលបានជ្រើស។"
          })}
        >
          <form className="grid gap-4 md:grid-cols-2" onSubmit={handleCreateInvoice}>
            <SelectField
              label={t(language, { en: "Contract", km: "កិច្ចសន្យា" })}
              name="contract_id"
              value={createForm.contract_id}
              onChange={(event) => setCreateForm((current) => ({ ...current, contract_id: event.target.value }))}
              options={contracts.map((contract) => ({
                value: contract.id,
                label: getCompactContractLabel(contract)
              }))}
              required
            />
            <FormField
              label={t(language, { en: "Billing Month", km: "ខែវិក្កយបត្រ" })}
              name="billing_month"
              type="month"
              value={createForm.billing_month}
              onChange={(event) => setCreateForm((current) => ({ ...current, billing_month: event.target.value }))}
              required
            />
            <FormField
              label={t(language, { en: "Other Charges", km: "ថ្លៃផ្សេងៗ" })}
              name="other_amount"
              type="number"
              value={createForm.other_amount}
              onChange={(event) => setCreateForm((current) => ({ ...current, other_amount: event.target.value }))}
            />
            <FormField
              label={t(language, { en: "Discount", km: "បញ្ចុះតម្លៃ" })}
              name="discount_amount"
              type="number"
              value={createForm.discount_amount}
              onChange={(event) => setCreateForm((current) => ({ ...current, discount_amount: event.target.value }))}
            />
            <FormField
              label={t(language, { en: "Penalty", km: "ពិន័យ" })}
              name="penalty_amount"
              type="number"
              value={createForm.penalty_amount}
              onChange={(event) => setCreateForm((current) => ({ ...current, penalty_amount: event.target.value }))}
            />
            <FormField
              label={t(language, { en: "Due Date", km: "ថ្ងៃផុតកំណត់" })}
              name="due_date"
              type="date"
              value={createForm.due_date}
              onChange={(event) => setCreateForm((current) => ({ ...current, due_date: event.target.value }))}
            />
            <div className="app-note-surface md:col-span-2 rounded-2xl bg-sand-50 px-4 py-3 text-sm text-ink-600">
              {t(language, {
                en: "The invoice will pull rent and utility amounts from the linked contract and billing month.",
                km: "វិក្កយបត្រនឹងទាញថ្លៃជួល និងថ្លៃទឹកភ្លើងពីកិច្ចសន្យា និងខែដែលបានជ្រើស។"
              })}
            </div>
            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={createSubmitting}
                className="rounded-2xl bg-brand-500 px-5 py-3 text-sm font-semibold leading-tight text-white transition hover:bg-brand-600 disabled:opacity-70"
              >
                {createSubmitting
                  ? t(language, { en: "Saving...", km: "កំពុងរក្សាទុក..." })
                  : t(language, { en: "Create Invoice", km: "បង្កើតវិក្កយបត្រ" })}
              </button>
            </div>
          </form>
        </SectionCard>

        <SectionCard
          title={t(language, { en: "Generate Monthly Invoices", km: "បង្កើតវិក្កយបត្រប្រចាំខែ" })}
          subtitle={t(language, {
            en: "Generate invoices in bulk for all active contracts in the selected month.",
            km: "បង្កើតវិក្កយបត្រជាក្រុម សម្រាប់កិច្ចសន្យាសកម្មទាំងអស់ក្នុងខែដែលបានជ្រើស។"
          })}
        >
          <form className="grid gap-4 md:grid-cols-2" onSubmit={handleGenerateMonthly}>
            <FormField
              label={t(language, { en: "Billing Month", km: "ខែវិក្កយបត្រ" })}
              name="billing_month"
              type="month"
              value={generateForm.billing_month}
              onChange={(event) =>
                setGenerateForm((current) => ({ ...current, billing_month: event.target.value }))
              }
              required
            />
            <FormField
              label={t(language, { en: "Due Date", km: "ថ្ងៃផុតកំណត់" })}
              name="due_date"
              type="date"
              value={generateForm.due_date}
              onChange={(event) => setGenerateForm((current) => ({ ...current, due_date: event.target.value }))}
            />
            <div className="app-note-surface md:col-span-2 rounded-2xl bg-sand-50 px-4 py-3 text-sm text-ink-600">
              {t(language, {
                en: `Total billed in this view: ${formatCurrency(totalBilled, currency, language)}`,
                km: `តម្លៃសរុបនៅក្នុងទិដ្ឋភាពនេះ៖ ${formatCurrency(totalBilled, currency, language)}`
              })}
            </div>
            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={generateSubmitting}
                className="rounded-2xl border border-brand-500 px-5 py-3 text-sm font-semibold leading-tight text-brand-700 transition hover:bg-brand-50 disabled:opacity-70"
              >
                {generateSubmitting
                  ? t(language, { en: "Generating...", km: "កំពុងបង្កើត..." })
                  : t(language, { en: "Generate Monthly", km: "បង្កើតប្រចាំខែ" })}
              </button>
            </div>
          </form>
        </SectionCard>
      </div>

      <SectionCard
        title={t(language, { en: "Invoice Filters", km: "តម្រងវិក្កយបត្រ" })}
        subtitle={t(language, {
          en: "Filter invoices by payment status and billing month.",
          km: "ច្រោះវិក្កយបត្រតាមស្ថានភាពបង់ប្រាក់ និងខែវិក្កយបត្រ។"
        })}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <SelectField
            label={t(language, { en: "Status", km: "ស្ថានភាព" })}
            name="status"
            value={filters.status}
            onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}
            options={buildEnumOptions(language, invoiceStatuses)}
          />
          <FormField
            label={t(language, { en: "Billing Month", km: "ខែវិក្កយបត្រ" })}
            name="billing_month"
            type="month"
            value={filters.billing_month}
            onChange={(event) => setFilters((current) => ({ ...current, billing_month: event.target.value }))}
          />
        </div>
      </SectionCard>

      <SectionCard
        title={t(language, { en: "Invoice List", km: "បញ្ជីវិក្កយបត្រ" })}
        subtitle={t(language, {
          en: "Review tenant billing, balances, and next billing actions at a glance.",
          km: "ពិនិត្យការចេញវិក្កយបត្រ សមតុល្យ និងសកម្មភាពបន្ទាប់របស់អ្នកជួលបានភ្លាមៗ។"
        })}
      >
        {invoices.length === 0 ? (
          <EmptyState
            title={t(language, { en: "No invoices found", km: "មិនមានវិក្កយបត្រ" })}
            description={t(language, {
              en: "Try changing the filters or create a new invoice.",
              km: "សូមប្តូរតម្រង ឬបង្កើតវិក្កយបត្រថ្មីមួយ។"
            })}
          />
        ) : (
          <div className="app-table-shell overflow-hidden rounded-[28px] border border-sand-200 bg-white">
            <div className="overflow-x-auto">
              <table className="app-table min-w-full table-fixed divide-y divide-sand-200">
                <thead className="bg-sand-50/80">
                  <tr>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Invoice", km: "វិក្កយបត្រ" })}
                    </th>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Billing", km: "ការចេញវិក្កយបត្រ" })}
                    </th>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Amounts", km: "ចំនួនទឹកប្រាក់" })}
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
                  {invoices.map((row) => (
                    <tr key={row.id} className="app-table-row align-top transition hover:bg-sand-50/60">
                      <td className="w-[15rem] px-5 py-4">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink-900" title={row.invoice_number}>
                            {row.invoice_number}
                          </p>
                          <p
                            className="mt-1 max-w-[15rem] text-sm text-ink-500 [overflow-wrap:anywhere]"
                            title={row.tenant_name}
                          >
                            {row.tenant_name}
                          </p>
                          <p className="mt-1 truncate text-xs text-ink-500" title={row.room_number}>
                            {row.room_number}
                          </p>
                        </div>
                      </td>
                      <td className="w-[10rem] px-5 py-4 text-sm text-ink-700">
                        <p className="whitespace-nowrap">{formatMonth(row.billing_month, language)}</p>
                        <p
                          className="mt-1 max-w-[12rem] text-xs text-ink-500 [overflow-wrap:anywhere]"
                          title={row.building_block || "-"}
                        >
                          {t(language, { en: "Block", km: "អគារ" })}: {row.building_block || "-"}
                        </p>
                      </td>
                      <td className="w-[12rem] px-5 py-4 text-sm text-ink-700">
                        <p className="whitespace-nowrap font-semibold text-ink-900">
                          {t(language, { en: "Total", km: "សរុប" })}: {formatCurrency(row.total_amount, currency, language)}
                        </p>
                        <p className="mt-1 text-xs text-ink-500">
                          {t(language, { en: "Paid", km: "បានបង់" })}: {formatCurrency(row.paid_amount, currency, language)}
                        </p>
                        <p className="mt-1 text-xs text-ink-500">
                          {t(language, { en: "Balance", km: "នៅសល់" })}: {formatCurrency(row.balance_due, currency, language)}
                        </p>
                      </td>
                      <td className="w-[7rem] px-5 py-4">
                        <StatusBadge status={row.invoice_status} />
                      </td>
                      <td className="w-[10rem] px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          <Link
                            to={`/invoices/${row.id}`}
                            className="rounded-xl border border-ink-200 px-3 py-2 text-xs font-medium leading-tight text-ink-700 transition hover:bg-sand-50"
                          >
                            {t(language, { en: "View", km: "មើល" })}
                          </Link>
                          {row.invoice_status !== "cancelled" ? (
                            <button
                              type="button"
                              onClick={() => openCancelDialog(row)}
                              className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-medium leading-tight text-rose-700 transition hover:bg-rose-50"
                            >
                              {t(language, { en: "Cancel", km: "បោះបង់" })}
                            </button>
                          ) : null}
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
        open={Boolean(invoiceToCancel)}
        title={t(language, { en: "Cancel Invoice", km: "បោះបង់វិក្កយបត្រ" })}
        description={
          invoiceToCancel
            ? t(language, {
                en: `Are you sure you want to cancel invoice ${invoiceToCancel.invoice_number}? This invoice will stay in the system as cancelled.`,
                km: `តើអ្នកពិតជាចង់បោះបង់វិក្កយបត្រ ${invoiceToCancel.invoice_number} មែនទេ? វានឹងនៅក្នុងប្រព័ន្ធជាស្ថានភាពបោះបង់។`
              })
            : ""
        }
        confirmLabel={t(language, { en: "Cancel Invoice", km: "បោះបង់វិក្កយបត្រ" })}
        confirming={cancelSubmitting}
        intent="danger"
        onConfirm={cancelInvoice}
        onClose={closeCancelDialog}
      />
    </div>
  );
}
