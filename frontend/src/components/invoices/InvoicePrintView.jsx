import { useLanguage } from "../../context/LanguageContext.jsx";
import { formatCurrency, formatDate, formatMonth } from "../../utils/format.js";
import { t } from "../../utils/i18n.js";

export default function InvoicePrintView({ invoice, currency = "USD" }) {
  const { language } = useLanguage();

  if (!invoice) {
    return null;
  }

  const logoUrl = invoice.settings?.logo_url || "/uploads/logos/Logo.png";
  const bankAccountDetails = invoice.settings?.bank_account_details?.trim() || "";
  const bankPaymentImageUrl = invoice.settings?.bank_payment_image_url?.trim?.() || "";
  const footerNote =
    invoice.notes ||
    invoice.settings?.receipt_footer ||
    t(language, {
      en: "Thank you for your payment.",
      km: "សូមអរគុណសម្រាប់ការទូទាត់របស់អ្នក។"
    });

  const bankAccounts = bankAccountDetails
    ? bankAccountDetails
        .split(/\n\s*\n/)
        .map((block) => block.split("\n").map((line) => line.trim()).filter(Boolean))
        .filter((block) => block.length > 0)
    : [];

  const hasPaymentInfo = bankAccounts.length > 0 || Boolean(bankPaymentImageUrl);

  return (
    <div className="print-surface rounded-[28px] border border-ink-100 bg-white p-7 shadow-panel">
      <div className="flex items-start justify-between gap-6 border-b border-ink-100 pb-5">
        <div className="flex items-start gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[20px] border border-sand-200 bg-sand-50">
            <img
              src={logoUrl}
              alt={invoice.settings?.business_name || "Business logo"}
              className="h-12 w-12 object-contain"
              onError={(event) => {
                event.currentTarget.src = "/uploads/logos/Logo.png";
              }}
            />
          </div>
          <div>
            <h1 className="font-khmer text-3xl font-bold text-ink-900">
              {t(language, { en: "Rental Invoice", km: "វិក្កយបត្រជួលបន្ទប់" })}
            </h1>
            <p className="mt-1 text-sm text-ink-500">
              {t(language, { en: "Invoice summary", km: "សង្ខេបវិក្កយបត្រ" })}
            </p>
            <div className="mt-3 inline-flex rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
              {invoice.invoice_number}
            </div>
          </div>
        </div>

        <div className="max-w-xs text-right text-sm text-ink-600">
          <p className="font-semibold text-ink-900 [overflow-wrap:anywhere]">{invoice.settings?.business_name}</p>
          <p className="[overflow-wrap:anywhere]">{invoice.settings?.phone}</p>
          <p className="[overflow-wrap:anywhere]">{invoice.settings?.address}</p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="space-y-1 text-sm text-ink-700">
          <p>
            <span className="font-semibold">{t(language, { en: "Room:", km: "បន្ទប់:" })}</span> {invoice.room_number}
          </p>
          <p>
            <span className="font-semibold">{t(language, { en: "Tenant:", km: "អ្នកជួល:" })}</span> {invoice.tenant_name}
          </p>
          <p>
            <span className="font-semibold">{t(language, { en: "Billing:", km: "ខែបង់:" })}</span>{" "}
            {formatMonth(invoice.billing_month, language)}
          </p>
        </div>

        <div className="space-y-1 text-sm text-ink-700 md:text-right">
          <p>
            <span className="font-semibold">{t(language, { en: "Invoice No:", km: "លេខវិក្កយបត្រ:" })}</span>{" "}
            {invoice.invoice_number}
          </p>
          <p>
            <span className="font-semibold">{t(language, { en: "Issued Date:", km: "ថ្ងៃចេញ:" })}</span>{" "}
            {formatDate(invoice.issued_date, language)}
          </p>
          <p>
            <span className="font-semibold">{t(language, { en: "Due Date:", km: "ថ្ងៃផុតកំណត់:" })}</span>{" "}
            {formatDate(invoice.due_date, language)}
          </p>
        </div>
      </div>

      <div className="mt-5 overflow-hidden rounded-3xl border border-ink-100">
        <table className="min-w-full">
          <thead className="bg-sand-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs uppercase tracking-[0.18em] text-ink-500">
                {t(language, { en: "Description", km: "បរិយាយ" })}
              </th>
              <th className="px-4 py-3 text-right text-xs uppercase tracking-[0.18em] text-ink-500">
                {t(language, { en: "Amount", km: "ចំនួនទឹកប្រាក់" })}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100 text-sm text-ink-700">
            <tr>
              <td className="px-4 py-3">{t(language, { en: "Rent", km: "ថ្លៃជួលបន្ទប់" })}</td>
              <td className="px-4 py-3 text-right">{formatCurrency(invoice.rent_amount, currency, language)}</td>
            </tr>
            <tr>
              <td className="px-4 py-3">{t(language, { en: "Water", km: "ទឹក" })}</td>
              <td className="px-4 py-3 text-right">{formatCurrency(invoice.water_amount, currency, language)}</td>
            </tr>
            <tr>
              <td className="px-4 py-3">{t(language, { en: "Electricity", km: "ភ្លើង" })}</td>
              <td className="px-4 py-3 text-right">{formatCurrency(invoice.electricity_amount, currency, language)}</td>
            </tr>
            <tr>
              <td className="px-4 py-3">{t(language, { en: "Other Charges", km: "ថ្លៃផ្សេងៗ" })}</td>
              <td className="px-4 py-3 text-right">{formatCurrency(invoice.other_amount, currency, language)}</td>
            </tr>
            <tr>
              <td className="px-4 py-3">{t(language, { en: "Discount", km: "បញ្ចុះតម្លៃ" })}</td>
              <td className="px-4 py-3 text-right">- {formatCurrency(invoice.discount_amount, currency, language)}</td>
            </tr>
            <tr>
              <td className="px-4 py-3">{t(language, { en: "Penalty", km: "ពិន័យ" })}</td>
              <td className="px-4 py-3 text-right">{formatCurrency(invoice.penalty_amount, currency, language)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-5 ml-auto max-w-sm space-y-2 text-sm">
        <div className="flex justify-between">
          <span>{t(language, { en: "Total", km: "សរុប" })}</span>
          <span>{formatCurrency(invoice.total_amount, currency, language)}</span>
        </div>
        <div className="flex justify-between">
          <span>{t(language, { en: "Paid", km: "បានបង់" })}</span>
          <span>{formatCurrency(invoice.paid_amount, currency, language)}</span>
        </div>
        <div className="flex justify-between border-t border-ink-100 pt-2 font-semibold text-ink-900">
          <span>{t(language, { en: "Balance Due", km: "នៅសល់" })}</span>
          <span>{formatCurrency(invoice.balance_due, currency, language)}</span>
        </div>
      </div>

      <div
        className={`mt-6 grid gap-4 ${hasPaymentInfo ? "md:grid-cols-[1.18fr_0.82fr]" : ""}`}
        style={{ breakInside: "avoid", pageBreakInside: "avoid" }}
      >
        {hasPaymentInfo ? (
          <div className="space-y-4" style={{ breakInside: "avoid", pageBreakInside: "avoid" }}>
            {bankAccounts.length ? (
              <div
                className="rounded-[24px] border border-brand-100 bg-brand-50/40 px-5 py-4"
                style={{ breakInside: "avoid", pageBreakInside: "avoid" }}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-ink-900">
                    {t(language, { en: "Bank Account Details", km: "ព័ត៌មានកុងធនាគារ" })}
                  </p>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-brand-700">
                    {t(language, { en: "Payment Info", km: "ព័ត៌មានបង់ប្រាក់" })}
                  </span>
                </div>

                <div className={`mt-4 grid gap-3 ${bankAccounts.length > 1 ? "sm:grid-cols-2" : ""}`}>
                  {bankAccounts.map((accountLines, index) => {
                    const [title, ...details] = accountLines;

                    return (
                      <div
                        key={`${title}-${index}`}
                        className="rounded-2xl border border-white/90 bg-white/95 px-4 py-3"
                        style={{ breakInside: "avoid", pageBreakInside: "avoid" }}
                      >
                        <p className="font-semibold leading-6 text-ink-900 [overflow-wrap:anywhere]">{title}</p>
                        {details.length ? (
                          <div className="mt-2 space-y-1.5 text-sm leading-6 text-ink-600">
                            {details.map((line, lineIndex) => (
                              <p key={`${line}-${lineIndex}`} className="[overflow-wrap:anywhere]">
                                {line}
                              </p>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {bankPaymentImageUrl ? (
              <div
                className="rounded-[24px] border border-sky-100 bg-sky-50/40 px-5 py-4"
                style={{ breakInside: "avoid", pageBreakInside: "avoid" }}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-ink-900">
                    {t(language, { en: "Bank Image / QR", km: "រូបភាពធនាគារ / QR បង់ប្រាក់" })}
                  </p>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-sky-700">
                    {t(language, { en: "Scan to Pay", km: "ស្កេនដើម្បីបង់" })}
                  </span>
                </div>

                <div className="mt-4 flex min-h-[220px] items-center justify-center overflow-hidden rounded-[24px] border border-white bg-white p-5">
                  <img
                    src={bankPaymentImageUrl}
                    alt={t(language, { en: "Bank payment image", km: "រូបភាពធនាគារ ឬ QR បង់ប្រាក់" })}
                    className="max-h-56 w-full object-contain"
                  />
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        <div
          className="rounded-[24px] border border-ink-100 bg-sand-50 px-5 py-4"
          style={{ breakInside: "avoid", pageBreakInside: "avoid" }}
        >
          <p className="text-sm font-semibold text-ink-900">
            {t(language, { en: "Notes", km: "កំណត់សម្គាល់" })}
          </p>
          <p className="mt-3 text-sm leading-7 text-ink-600 [overflow-wrap:anywhere]">{footerNote}</p>
        </div>
      </div>

      <div
        className="mt-8 grid gap-6 border-t border-ink-100 pt-6 md:grid-cols-2"
        style={{ breakInside: "avoid", pageBreakInside: "avoid" }}
      >
        <div className="rounded-[24px] border border-sand-200 bg-white px-5 py-4">
          <p className="text-sm font-semibold text-ink-900">
            {t(language, { en: "Prepared By", km: "អ្នករៀបចំ" })}
          </p>
          <div className="mt-12 border-t border-dashed border-ink-300 pt-3 text-sm text-ink-600">
            <p className="font-medium text-ink-900">{invoice.created_by_name || "-"}</p>
            <p>{t(language, { en: "Admin / Staff Signature", km: "ហត្ថលេខា Admin / Staff" })}</p>
          </div>
        </div>

        <div className="rounded-[24px] border border-sand-200 bg-white px-5 py-4">
          <p className="text-sm font-semibold text-ink-900">
            {t(language, { en: "Received By", km: "អ្នកទទួល" })}
          </p>
          <div className="mt-12 border-t border-dashed border-ink-300 pt-3 text-sm text-ink-600">
            <p className="font-medium text-ink-900">{invoice.tenant_name || "-"}</p>
            <p>{t(language, { en: "Tenant Signature", km: "ហត្ថលេខាអ្នកជួល" })}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
