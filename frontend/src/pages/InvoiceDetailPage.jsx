import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import InvoicePrintView from "../components/invoices/InvoicePrintView.jsx";
import DataTable from "../components/ui/DataTable.jsx";
import ErrorState from "../components/ui/ErrorState.jsx";
import LoadingState from "../components/ui/LoadingState.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import SectionCard from "../components/ui/SectionCard.jsx";
import StatCard from "../components/ui/StatCard.jsx";
import StatusBadge from "../components/ui/StatusBadge.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { invoicesService } from "../services/invoicesService.js";
import { formatCurrency, formatDate } from "../utils/format.js";
import { t } from "../utils/i18n.js";

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const { language } = useLanguage();
  const isPrintMode = location.pathname.endsWith("/print");
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadInvoice = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await invoicesService.get(id);
      setInvoice(data);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, { en: "Unable to load invoice", km: "មិនអាចផ្ទុកវិក្កយបត្របានទេ" })
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoice();
  }, [id]);

  useEffect(() => {
    if (isPrintMode && invoice) {
      setTimeout(() => window.print(), 150);
    }
  }, [invoice, isPrintMode]);

  if (loading) {
    return <LoadingState label={t(language, { en: "Loading invoice...", km: "កំពុងផ្ទុកវិក្កយបត្រ..." })} />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadInvoice} />;
  }

  const currency = invoice?.settings?.default_currency || "USD";

  if (isPrintMode) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <InvoicePrintView invoice={invoice} currency={currency} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(language, { en: "Invoice Details", km: "ព័ត៌មានលម្អិតវិក្កយបត្រ" })}
        subtitle={`${t(language, { en: "Invoice", km: "វិក្កយបត្រ" })} ${invoice.invoice_number}`}
        actions={[
          <Link
            key="back"
            to="/invoices"
            className="rounded-2xl border border-ink-200 px-4 py-3 text-sm font-medium text-ink-700"
          >
            {t(language, { en: "Back", km: "ត្រឡប់ក្រោយ" })}
          </Link>,
          <Link
            key="payments"
            to={`/payments?invoiceId=${invoice.id}`}
            className="rounded-2xl border border-brand-500 px-4 py-3 text-sm font-medium text-brand-600"
          >
            {t(language, { en: "Record Payment", km: "កត់ត្រាការទូទាត់" })}
          </Link>,
          <Link
            key="print"
            to={`/invoices/${invoice.id}/print`}
            className="rounded-2xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white"
          >
            {t(language, { en: "Print", km: "បោះពុម្ព" })}
          </Link>
        ]}
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t(language, { en: "Invoice Status", km: "ស្ថានភាពវិក្កយបត្រ" })} value={<StatusBadge status={invoice.invoice_status} />} />
        <StatCard label={t(language, { en: "Total Amount", km: "ចំនួនសរុប" })} value={formatCurrency(invoice.total_amount, currency, language)} />
        <StatCard label={t(language, { en: "Paid Amount", km: "ចំនួនបានបង់" })} value={formatCurrency(invoice.paid_amount, currency, language)} tone="accent" />
        <StatCard label={t(language, { en: "Balance Due", km: "ចំនួននៅសល់" })} value={formatCurrency(invoice.balance_due, currency, language)} tone="warning" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <SectionCard title={t(language, { en: "Invoice Summary", km: "សង្ខេបវិក្កយបត្រ" })}>
          <div className="grid gap-3 text-sm text-ink-700">
            <p><span className="font-semibold">{t(language, { en: "Room:", km: "បន្ទប់:" })}</span> {invoice.room_number}</p>
            <p><span className="font-semibold">{t(language, { en: "Tenant:", km: "អ្នកជួល:" })}</span> {invoice.tenant_name}</p>
            <p><span className="font-semibold">{t(language, { en: "Issued Date:", km: "ថ្ងៃចេញ:" })}</span> {formatDate(invoice.issued_date, language)}</p>
            <p><span className="font-semibold">{t(language, { en: "Due Date:", km: "ថ្ងៃផុតកំណត់:" })}</span> {formatDate(invoice.due_date, language)}</p>
            <p><span className="font-semibold">{t(language, { en: "Rent:", km: "ថ្លៃជួល:" })}</span> {formatCurrency(invoice.rent_amount, currency, language)}</p>
            <p><span className="font-semibold">{t(language, { en: "Water:", km: "ទឹក:" })}</span> {formatCurrency(invoice.water_amount, currency, language)}</p>
            <p><span className="font-semibold">{t(language, { en: "Electricity:", km: "ភ្លើង:" })}</span> {formatCurrency(invoice.electricity_amount, currency, language)}</p>
            <p><span className="font-semibold">{t(language, { en: "Other:", km: "ផ្សេងៗ:" })}</span> {formatCurrency(invoice.other_amount, currency, language)}</p>
            <p><span className="font-semibold">{t(language, { en: "Discount:", km: "បញ្ចុះតម្លៃ:" })}</span> {formatCurrency(invoice.discount_amount, currency, language)}</p>
            <p><span className="font-semibold">{t(language, { en: "Penalty:", km: "ពិន័យ:" })}</span> {formatCurrency(invoice.penalty_amount, currency, language)}</p>
            <p><span className="font-semibold">{t(language, { en: "Notes:", km: "កំណត់ចំណាំ:" })}</span> {invoice.notes || "-"}</p>
          </div>
        </SectionCard>

        <SectionCard title={t(language, { en: "Payments Applied", km: "ការទូទាត់ដែលបានអនុវត្ត" })}>
          <DataTable
            rows={invoice.payments || []}
            columns={[
              { header: t(language, { en: "Date", km: "កាលបរិច្ឆេទ" }), render: (row) => formatDate(row.payment_date, language) },
              { header: t(language, { en: "Method", km: "វិធីទូទាត់" }), render: (row) => <StatusBadge status={row.payment_method} /> },
              { header: t(language, { en: "Amount", km: "ចំនួនទឹកប្រាក់" }), render: (row) => formatCurrency(row.amount, currency, language) },
              { header: t(language, { en: "Reference", km: "លេខយោង" }), render: (row) => row.reference_no || "-" },
              { header: t(language, { en: "Received By", km: "ទទួលដោយ" }), key: "received_by_name" }
            ]}
            emptyTitle={t(language, { en: "No payments recorded yet", km: "មិនទាន់មានការទូទាត់" })}
          />
        </SectionCard>
      </div>

      <SectionCard title={t(language, { en: "Printable Invoice Preview", km: "មើលមុនការបោះពុម្ពវិក្កយបត្រ" })}>
        <InvoicePrintView invoice={invoice} currency={currency} />
      </SectionCard>
    </div>
  );
}
