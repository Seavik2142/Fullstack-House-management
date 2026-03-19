import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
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
import { invoicesService } from "../services/invoicesService.js";
import { paymentsService } from "../services/paymentsService.js";
import { settingsService } from "../services/settingsService.js";
import { paymentMethods } from "../utils/constants.js";
import { formatCurrency, formatDate } from "../utils/format.js";
import { buildEnumOptions, t } from "../utils/i18n.js";

const today = new Date().toISOString().slice(0, 10);

const getCompactInvoiceLabel = (invoice) => {
  const tenantName = invoice.tenant_name || "";

  if (tenantName.length <= 22) {
    return `${invoice.invoice_number} - ${invoice.room_number} - ${tenantName}`;
  }

  return `${invoice.invoice_number} - ${invoice.room_number} - ${tenantName.slice(0, 22)}...`;
};

export default function PaymentPage() {
  const [searchParams] = useSearchParams();
  const { language } = useLanguage();
  const { showError, showSuccess } = useNotifier();
  const [payments, setPayments] = useState([]);
  const [invoiceOptions, setInvoiceOptions] = useState([]);
  const [currency, setCurrency] = useState("USD");
  const [form, setForm] = useState({
    invoice_id: searchParams.get("invoiceId") || "",
    payment_date: today,
    payment_method: "cash",
    amount: "",
    reference_no: "",
    notes: ""
  });
  const [loading, setLoading] = useState(true);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const metaLabelClass =
    language === "km"
      ? "text-sm font-semibold text-ink-500"
      : "text-xs font-semibold uppercase tracking-[0.18em] text-ink-500";

  const loadPayments = async ({ preserveView = false } = {}) => {
    if (!preserveView) {
      setLoading(true);
    }
    setError("");

    try {
      const [paymentData, invoiceData, settingsData] = await Promise.all([
        paymentsService.list(),
        invoicesService.list(),
        settingsService.getSettings()
      ]);
      setPayments(paymentData);
      setInvoiceOptions(invoiceData.filter((invoice) => ["unpaid", "partial"].includes(invoice.invoice_status)));
      setCurrency(settingsData.default_currency);
      setLoadedOnce(true);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, { en: "Unable to load payments", km: "មិនអាចទាញយកទិន្នន័យការទូទាត់បានទេ។" })
      );
    } finally {
      if (!preserveView) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadPayments();
  }, []);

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

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      await paymentsService.create({
        ...form,
        invoice_id: Number(form.invoice_id),
        amount: Number(form.amount)
      });
      setMessage(t(language, { en: "Payment recorded successfully", km: "បានកត់ត្រាការទូទាត់ដោយជោគជ័យ។" }));
      setForm((current) => ({
        ...current,
        amount: "",
        reference_no: "",
        notes: ""
      }));
      await loadPayments({ preserveView: loadedOnce });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, { en: "Unable to record payment", km: "មិនអាចកត់ត្រាការទូទាត់បានទេ។" })
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState label={t(language, { en: "Loading payments...", km: "កំពុងផ្ទុកការទូទាត់..." })} />;
  }

  if (error && !loadedOnce) {
    return <ErrorState message={error} onRetry={loadPayments} />;
  }

  const totalCollected = payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const todaysPayments = payments.filter((payment) => payment.payment_date?.slice(0, 10) === today).length;
  const selectedInvoice = invoiceOptions.find((invoice) => String(invoice.id) === String(form.invoice_id)) || null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(language, { en: "Payments", km: "ការទូទាត់" })}
        subtitle={t(language, {
          en: "Record invoice payments cleanly and keep collection history easy to review.",
          km: "កត់ត្រាការទូទាត់វិក្កយបត្រឲ្យបានច្បាស់លាស់ និងធ្វើឲ្យប្រវត្តិការប្រមូលប្រាក់ងាយស្រួលពិនិត្យ។"
        })}
      />

      {message ? <div className="app-flash-success rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div> : null}
      {error ? <div className="app-flash-error rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryStatCard
          label={t(language, { en: "Payments Logged", km: "ការទូទាត់ដែលបានកត់ត្រា" })}
          value={payments.length}
          hint={t(language, { en: "All received payment records", km: "កំណត់ត្រាការទូទាត់ដែលបានទទួលទាំងអស់" })}
        />
        <SummaryStatCard
          label={t(language, { en: "Collected", km: "ប្រាក់ដែលបានទទួល" })}
          value={formatCurrency(totalCollected, currency, language)}
          hint={t(language, { en: "Total payment value", km: "ចំនួនទឹកប្រាក់ដែលបានទទួលសរុប" })}
          tone="bg-emerald-50"
        />
        <SummaryStatCard
          label={t(language, { en: "Today", km: "ថ្ងៃនេះ" })}
          value={todaysPayments}
          hint={t(language, { en: "Payments posted today", km: "ការទូទាត់ដែលបានកត់ត្រានៅថ្ងៃនេះ" })}
          tone="bg-sky-50"
        />
        <SummaryStatCard
          label={t(language, { en: "Open Invoices", km: "វិក្កយបត្រដែលនៅបើក" })}
          value={invoiceOptions.length}
          hint={t(language, { en: "Invoices ready to receive payments", km: "វិក្កយបត្រដែលអាចទទួលការទូទាត់បាន" })}
          tone="bg-amber-50"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.88fr_1.12fr]">
        <SectionCard
          title={t(language, { en: "Record Payment", km: "កត់ត្រាការទូទាត់" })}
          subtitle={t(language, {
            en: "Choose an open invoice, add the payment method, and save the received amount.",
            km: "ជ្រើសរើសវិក្កយបត្រដែលនៅបើក បន្ថែមវិធីទូទាត់ ហើយរក្សាទុកចំនួនទឹកប្រាក់ដែលបានទទួល។"
          })}
        >
          <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
            <SelectField
              label={t(language, { en: "Invoice", km: "វិក្កយបត្រ" })}
              name="invoice_id"
              value={form.invoice_id}
              onChange={handleChange}
              options={invoiceOptions.map((invoice) => ({
                value: invoice.id,
                label: getCompactInvoiceLabel(invoice)
              }))}
              required
            />
            <FormField
              label={t(language, { en: "Payment Date", km: "ថ្ងៃទូទាត់" })}
              name="payment_date"
              type="date"
              value={form.payment_date}
              onChange={handleChange}
              required
            />
            <SelectField
              label={t(language, { en: "Method", km: "វិធីទូទាត់" })}
              name="payment_method"
              value={form.payment_method}
              onChange={handleChange}
              options={buildEnumOptions(language, paymentMethods)}
              required
            />
            <FormField
              label={t(language, { en: "Amount", km: "ចំនួនទឹកប្រាក់" })}
              name="amount"
              type="number"
              value={form.amount}
              onChange={handleChange}
              required
            />
            <FormField
              label={t(language, { en: "Reference No", km: "លេខយោង" })}
              name="reference_no"
              value={form.reference_no}
              onChange={handleChange}
            />
            <FormField
              label={t(language, { en: "Notes", km: "កំណត់ចំណាំ" })}
              name="notes"
              value={form.notes}
              onChange={handleChange}
            />

            <div className="app-note-surface md:col-span-2 rounded-2xl bg-sand-50 px-4 py-3 text-sm text-ink-600">
              {selectedInvoice
                ? t(language, {
                    en: `Selected invoice balance: ${formatCurrency(selectedInvoice.balance_due, currency, language)}`,
                    km: `សមតុល្យវិក្កយបត្រដែលបានជ្រើស៖ ${formatCurrency(selectedInvoice.balance_due, currency, language)}`
                  })
                : t(language, {
                    en: "Select an invoice to see the current balance before saving payment.",
                    km: "សូមជ្រើសរើសវិក្កយបត្រ ដើម្បីមើលសមតុល្យបច្ចុប្បន្ន មុននឹងរក្សាទុកការទូទាត់។"
                  })}
            </div>

            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-2xl bg-brand-500 px-5 py-3 text-sm font-semibold leading-tight text-white transition hover:bg-brand-600 disabled:opacity-70"
              >
                {submitting
                  ? t(language, { en: "Saving...", km: "កំពុងរក្សាទុក..." })
                  : t(language, { en: "Record Payment", km: "កត់ត្រាការទូទាត់" })}
              </button>
            </div>
          </form>
        </SectionCard>

        <SectionCard
          title={t(language, { en: "Payment History", km: "ប្រវត្តិការទូទាត់" })}
          subtitle={t(language, {
            en: "A structured view of who paid, how they paid, and how much was received.",
            km: "ទិដ្ឋភាពច្បាស់លាស់អំពីអ្នកដែលបានបង់ វិធីទូទាត់ និងចំនួនទឹកប្រាក់ដែលបានទទួល។"
          })}
        >
          {payments.length === 0 ? (
            <EmptyState
              title={t(language, { en: "No payments found", km: "មិនមានការទូទាត់" })}
              description={t(language, {
                en: "Create the first payment record to start tracking collections.",
                km: "សូមបង្កើតកំណត់ត្រាការទូទាត់ដំបូង ដើម្បីចាប់ផ្តើមតាមដានការប្រមូលប្រាក់។"
              })}
            />
          ) : (
            <div className="app-table-shell overflow-hidden rounded-[28px] border border-sand-200 bg-white">
              <div className="overflow-x-auto">
                <table className="app-table min-w-full table-fixed divide-y divide-sand-200">
                  <thead className="bg-sand-50/80">
                    <tr>
                      <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                        {t(language, { en: "Payment", km: "ការទូទាត់" })}
                      </th>
                      <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                        {t(language, { en: "Invoice", km: "វិក្កយបត្រ" })}
                      </th>
                      <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                        {t(language, { en: "Method", km: "វិធីទូទាត់" })}
                      </th>
                      <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                        {t(language, { en: "Amount", km: "ចំនួនទឹកប្រាក់" })}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand-200">
                    {payments.map((row) => (
                      <tr key={row.id} className="app-table-row align-top transition hover:bg-sand-50/60">
                        <td className="w-[11rem] px-5 py-4">
                          <div className="min-w-0">
                            <p className="whitespace-nowrap font-semibold text-ink-900">
                              {formatDate(row.payment_date, language)}
                            </p>
                            <p
                              className="mt-1 max-w-[13rem] text-sm text-ink-500 [overflow-wrap:anywhere]"
                              title={row.received_by_name || "-"}
                            >
                              {row.received_by_name || "-"}
                            </p>
                            <p className="mt-1 max-w-[13rem] truncate text-xs text-ink-500" title={row.reference_no || "-"}>
                              {row.reference_no || "-"}
                            </p>
                          </div>
                        </td>
                        <td className="w-[15rem] px-5 py-4 text-sm text-ink-700">
                          <p className="font-semibold text-ink-900">{row.invoice_number}</p>
                          <p
                            className="mt-1 max-w-[15rem] text-sm text-ink-500 [overflow-wrap:anywhere]"
                            title={row.tenant_name}
                          >
                            {row.tenant_name}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <span
                              className="app-inline-chip max-w-[10rem] truncate rounded-full bg-sand-50 px-3 py-1 text-xs font-medium text-ink-700"
                              title={row.room_number}
                            >
                              {row.room_number}
                            </span>
                            <StatusBadge status={row.invoice_status} />
                          </div>
                        </td>
                        <td className="w-[7rem] px-5 py-4">
                          <StatusBadge status={row.payment_method} />
                        </td>
                        <td className="w-[8rem] px-5 py-4 text-sm text-ink-700">
                          <p className="whitespace-nowrap font-semibold text-ink-900">
                            {formatCurrency(row.amount, currency, language)}
                          </p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
