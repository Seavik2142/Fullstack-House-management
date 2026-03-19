import { useEffect, useState } from "react";
import ErrorState from "../components/ui/ErrorState.jsx";
import FormField from "../components/ui/FormField.jsx";
import LoadingState from "../components/ui/LoadingState.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import SectionCard from "../components/ui/SectionCard.jsx";
import SelectField from "../components/ui/SelectField.jsx";
import SummaryStatCard from "../components/ui/SummaryStatCard.jsx";
import TextareaField from "../components/ui/TextareaField.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useNotifier } from "../context/NotificationContext.jsx";
import { settingsService } from "../services/settingsService.js";
import { formatCurrency } from "../utils/format.js";
import { t } from "../utils/i18n.js";

const normalizeSettingsForm = (data) => ({
  ...data,
  business_name: data.business_name || "",
  logo_url: data.logo_url || "",
  phone: data.phone || "",
  address: data.address || "",
  default_currency: data.default_currency || "USD",
  language: data.language || "km",
  water_price_per_unit: data.water_price_per_unit ?? 0,
  electricity_price_per_unit: data.electricity_price_per_unit ?? 0,
  invoice_prefix: data.invoice_prefix || "INV",
  receipt_footer: data.receipt_footer || "",
  late_fee_default: data.late_fee_default ?? 0,
  contract_expiry_alert_days: data.contract_expiry_alert_days ?? 7,
  unpaid_invoice_alert_days: data.unpaid_invoice_alert_days ?? 7,
  bank_account_details: data.bank_account_details || "",
  bank_payment_image_url: data.bank_payment_image_url || ""
});

export default function SettingsPage() {
  const { language, setLanguage } = useLanguage();
  const { showError, showSuccess } = useNotifier();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const loadSettings = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await settingsService.getSettings();
        setForm(normalizeSettingsForm(data));
      } catch (requestError) {
        setError(
          requestError.response?.data?.message ||
            t(language, {
              en: "Unable to load settings",
              km: "មិនអាចទាញយកការកំណត់បានទេ។"
            })
        );
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, [language]);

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

    if (message) {
      setMessage("");
    }

    if (error) {
      setError("");
    }
  };

  const handleLogoUpload = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError(
        t(language, {
          en: "Please choose an image file for the logo.",
          km: "សូមជ្រើសរើសឯកសាររូបភាពសម្រាប់ logo។"
        })
      );
      event.target.value = "";
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      setError(
        t(language, {
          en: "The logo image must be smaller than 3 MB.",
          km: "រូបភាព logo ត្រូវតែតូចជាង 3 MB។"
        })
      );
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setForm((current) => ({
        ...current,
        logo_url: typeof reader.result === "string" ? reader.result : ""
      }));
      setError("");
      setMessage(
        t(language, {
          en: "Logo image ready. Save settings to apply it across the system.",
          km: "រូបភាព logo បានត្រៀមរួចហើយ។ សូមរក្សាទុក Settings ដើម្បីឲ្យវាប្រើទូទាំងប្រព័ន្ធ។"
        })
      );
      event.target.value = "";
    };

    reader.onerror = () => {
      setError(
        t(language, {
          en: "Unable to read the selected logo image. Please try another file.",
          km: "មិនអាចអានរូបភាព logo ដែលបានជ្រើសរើសបានទេ។ សូមសាកល្បងជាមួយឯកសារផ្សេងទៀត។"
        })
      );
      event.target.value = "";
    };

    reader.readAsDataURL(file);
  };

  const handleLogoRemove = () => {
    setForm((current) => ({ ...current, logo_url: "" }));
    setError("");
    setMessage(
      t(language, {
        en: "Logo removed. Save settings to restore the default image across the system.",
        km: "បានលុប logo ចេញហើយ។ សូមរក្សាទុក Settings ដើម្បីឲ្យប្រព័ន្ធត្រឡប់ទៅរូបភាពដើម។"
      })
    );
  };

  const handleBankImageUpload = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError(
        t(language, {
          en: "Please choose an image file for the bank payment image.",
          km: "សូមជ្រើសរើសឯកសាររូបភាពសម្រាប់រូបភាពធនាគារ ឬ QR បង់ប្រាក់។"
        })
      );
      event.target.value = "";
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      setError(
        t(language, {
          en: "The bank payment image must be smaller than 3 MB.",
          km: "រូបភាពធនាគារ ឬ QR បង់ប្រាក់ ត្រូវតែតូចជាង 3 MB។"
        })
      );
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setForm((current) => ({
        ...current,
        bank_payment_image_url: typeof reader.result === "string" ? reader.result : ""
      }));
      setError("");
      setMessage(
        t(language, {
          en: "Bank payment image ready. Save settings to use it on printed invoices.",
          km: "រូបភាពធនាគារ ឬ QR បានត្រៀមរួចហើយ។ សូមរក្សាទុក Settings ដើម្បីឲ្យវាចេញលើវិក្កយបត្រពេលបោះពុម្ព។"
        })
      );
      event.target.value = "";
    };

    reader.onerror = () => {
      setError(
        t(language, {
          en: "Unable to read the selected image. Please try another file.",
          km: "មិនអាចអានរូបភាពដែលបានជ្រើសរើសបានទេ។ សូមសាកល្បងជាមួយឯកសារផ្សេងទៀត។"
        })
      );
      event.target.value = "";
    };

    reader.readAsDataURL(file);
  };

  const handleBankImageRemove = () => {
    setForm((current) => ({ ...current, bank_payment_image_url: "" }));
    setError("");
    setMessage(
      t(language, {
        en: "Bank payment image removed. Save settings to update printed invoices.",
        km: "បានលុបរូបភាពធនាគារ ឬ QR ចេញហើយ។ សូមរក្សាទុក Settings ដើម្បីអាប់ដេតវិក្កយបត្រពេលបោះពុម្ព។"
      })
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");
    setError("");

    const payload = {
      ...form,
      water_price_per_unit: Number(form.water_price_per_unit),
      electricity_price_per_unit: Number(form.electricity_price_per_unit),
      late_fee_default: Number(form.late_fee_default),
      contract_expiry_alert_days: Number(form.contract_expiry_alert_days),
      unpaid_invoice_alert_days: Number(form.unpaid_invoice_alert_days)
    };

    try {
      const updatedSettings = await settingsService.updateSettings(payload);
      const normalized = normalizeSettingsForm(updatedSettings);
      setForm(normalized);
      setLanguage(normalized.language);
      setMessage(
        t(normalized.language, {
          en: "Settings updated successfully",
          km: "បានរក្សាទុកការកំណត់ដោយជោគជ័យ"
        })
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, {
            en: "Unable to update settings",
            km: "មិនអាចកែប្រែការកំណត់បានទេ។"
          })
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !form) {
    if (error && !form) {
      return <ErrorState message={error} />;
    }

    return (
      <LoadingState
        label={t(language, {
          en: "Loading settings...",
          km: "កំពុងផ្ទុកការកំណត់..."
        })}
      />
    );
  }

  const activeLanguageLabel =
    form.language === "en"
      ? t(language, { en: "English", km: "អង់គ្លេស" })
      : t(language, { en: "Khmer", km: "ខ្មែរ" });

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(language, { en: "Settings", km: "ការកំណត់" })}
        subtitle={t(language, {
          en: "Manage branding, billing defaults, alerts, and print information from one place.",
          km: "គ្រប់គ្រងម៉ាកសញ្ញា តម្លៃដើម ការជូនដំណឹង និងព័ត៌មានសម្រាប់ការបោះពុម្ពពីកន្លែងតែមួយ។"
        })}
        actions={[
          <button
            key="save-settings"
            form="settings-form"
            type="submit"
            disabled={submitting}
            className="rounded-2xl bg-brand-500 px-4 py-3 text-sm font-semibold leading-tight text-white transition hover:bg-brand-600 disabled:opacity-70"
          >
            {submitting
              ? t(language, { en: "Saving...", km: "កំពុងរក្សាទុក..." })
              : t(language, { en: "Save Settings", km: "រក្សាទុកការកំណត់" })}
          </button>
        ]}
      />

      {message ? (
        <div className="app-flash-success rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>
      ) : null}
      {error ? <div className="app-flash-error rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

      <form id="settings-form" className="space-y-6" onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryStatCard
            label={t(language, { en: "Default Currency", km: "រូបិយប័ណ្ណដើម" })}
            value={form.default_currency}
            hint={t(language, { en: "Used across the system", km: "ប្រើនៅទូទាំងប្រព័ន្ធ" })}
          />
          <SummaryStatCard
            label={t(language, { en: "Interface Language", km: "ភាសាប្រព័ន្ធ" })}
            value={activeLanguageLabel}
            hint={t(language, { en: "Current admin UI", km: "ភាសា UI បច្ចុប្បន្ន" })}
            tone="bg-sky-50"
          />
          <SummaryStatCard
            label={t(language, { en: "Water Rate", km: "តម្លៃទឹក" })}
            value={formatCurrency(form.water_price_per_unit, form.default_currency, language)}
            hint={t(language, { en: "Default per unit", km: "តម្លៃដើមក្នុង 1 ឯកតា" })}
            tone="bg-emerald-50"
          />
          <SummaryStatCard
            label={t(language, { en: "Electric Rate", km: "តម្លៃភ្លើង" })}
            value={formatCurrency(form.electricity_price_per_unit, form.default_currency, language)}
            hint={t(language, { en: "Default per unit", km: "តម្លៃដើមក្នុង 1 ឯកតា" })}
            tone="bg-amber-50"
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
          <SectionCard
            title={t(language, { en: "Business Profile", km: "ព័ត៌មានអាជីវកម្ម" })}
            subtitle={t(language, {
              en: "Update the business name, contact details, and logo used throughout the system.",
              km: "កែប្រែឈ្មោះអាជីវកម្ម ព័ត៌មានទំនាក់ទំនង និង logo ដែលប្រើនៅទូទាំងប្រព័ន្ធ។"
            })}
          >
            <div className="grid gap-5 lg:grid-cols-[0.72fr_1.28fr]">
              <div className="rounded-[28px] border border-sand-200 bg-sand-50 p-5">
                <div className="flex justify-center">
                  <div className="flex h-36 w-36 items-center justify-center overflow-hidden rounded-[32px] bg-white shadow-sm">
                    <img
                      src={form.logo_url || "/uploads/logos/Logo.png"}
                      alt={t(language, { en: "Business logo", km: "ឡូហ្គោអាជីវកម្ម" })}
                      className="h-28 w-28 object-contain"
                      onError={(event) => {
                        event.currentTarget.src = "/uploads/logos/Logo.png";
                      }}
                    />
                  </div>
                </div>
                <div className="mt-5 space-y-3 text-sm text-ink-600">
                  <p className="font-semibold leading-7 text-ink-900 [overflow-wrap:anywhere]">{form.business_name}</p>
                  <p className="[overflow-wrap:anywhere]">{form.phone || "-"}</p>
                  <p className="[overflow-wrap:anywhere]">
                    {form.address ||
                      t(language, {
                        en: "No address yet",
                        km: "មិនទាន់មានអាសយដ្ឋាន"
                      })}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <FormField
                  label={t(language, { en: "Business Name", km: "ឈ្មោះអាជីវកម្ម" })}
                  name="business_name"
                  value={form.business_name}
                  onChange={handleChange}
                  required
                />
                <FormField
                  label={t(language, { en: "Phone", km: "លេខទូរស័ព្ទ" })}
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  required
                />
                <div className="md:col-span-2">
                  <FormField
                    label={t(language, { en: "Logo URL", km: "ទីតាំង logo" })}
                    name="logo_url"
                    value={form.logo_url}
                    onChange={handleChange}
                    placeholder="/uploads/logos/Logo.png"
                  />
                </div>
                <div className="md:col-span-2 rounded-[24px] border border-sand-200 bg-sand-50 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-ink-900">
                        {t(language, { en: "Upload Logo", km: "បញ្ចូលរូបភាព logo" })}
                      </p>
                      <p className="mt-2 text-sm leading-7 text-ink-600">
                        {t(language, {
                          en: "Choose an image file if you want to change the logo without typing a URL.",
                          km: "ជ្រើសរើសឯកសាររូបភាព ប្រសិនបើអ្នកចង់ប្ដូរ logo ដោយមិនចាំបាច់វាយ URL។"
                        })}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <label
                        htmlFor="logo-image-upload"
                        className="inline-flex cursor-pointer items-center justify-center rounded-2xl bg-brand-500 px-4 py-2.5 text-sm font-semibold leading-tight text-white transition hover:bg-brand-600"
                      >
                        {t(language, { en: "Upload Logo", km: "បញ្ចូល logo" })}
                      </label>
                      {form.logo_url ? (
                        <button
                          type="button"
                          onClick={handleLogoRemove}
                          className="rounded-2xl border border-rose-200 px-4 py-2.5 text-sm font-semibold leading-tight text-rose-600 transition hover:bg-rose-50"
                        >
                          {t(language, { en: "Remove", km: "លុបចេញ" })}
                        </button>
                      ) : null}
                    </div>
                  </div>

                  <input
                    id="logo-image-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="sr-only"
                  />

                  <p className="mt-3 text-xs leading-6 text-ink-500">
                    {t(language, {
                      en: "Recommended: square PNG or JPG, maximum 3 MB.",
                      km: "ណែនាំ: រូបភាពការ៉េ PNG ឬ JPG ទំហំអតិបរមា 3 MB។"
                    })}
                  </p>
                </div>
                <div className="md:col-span-2">
                  <TextareaField
                    label={t(language, { en: "Address", km: "អាសយដ្ឋាន" })}
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title={t(language, { en: "Billing & Localization", km: "ការចេញវិក្កយបត្រ និងភាសា" })}
            subtitle={t(language, {
              en: "Control language, currency, invoice prefix, late fee default, and utility prices.",
              km: "កំណត់ភាសា រូបិយប័ណ្ណ បុព្វបទវិក្កយបត្រ ថ្លៃពិន័យដើម និងតម្លៃទឹកភ្លើង។"
            })}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <SelectField
                label={t(language, { en: "Language", km: "ភាសា" })}
                name="language"
                value={form.language}
                onChange={handleChange}
                options={[
                  { value: "km", label: t(language, { en: "Khmer", km: "ខ្មែរ" }) },
                  { value: "en", label: t(language, { en: "English", km: "អង់គ្លេស" }) }
                ]}
                required
              />
              <SelectField
                label={t(language, { en: "Default Currency", km: "រូបិយប័ណ្ណដើម" })}
                name="default_currency"
                value={form.default_currency}
                onChange={handleChange}
                options={[
                  { value: "USD", label: "USD" },
                  { value: "KHR", label: "KHR" }
                ]}
                required
              />
              <FormField
                label={t(language, { en: "Invoice Prefix", km: "បុព្វបទវិក្កយបត្រ" })}
                name="invoice_prefix"
                value={form.invoice_prefix}
                onChange={handleChange}
                required
              />
              <FormField
                label={t(language, { en: "Late Fee Default", km: "ថ្លៃពិន័យដើម" })}
                name="late_fee_default"
                type="number"
                value={form.late_fee_default}
                onChange={handleChange}
                required
              />
              <FormField
                label={t(language, { en: "Water Price / Unit", km: "តម្លៃទឹក / ឯកតា" })}
                name="water_price_per_unit"
                type="number"
                value={form.water_price_per_unit}
                onChange={handleChange}
                required
              />
              <FormField
                label={t(language, { en: "Electricity Price / Unit", km: "តម្លៃភ្លើង / ឯកតា" })}
                name="electricity_price_per_unit"
                type="number"
                value={form.electricity_price_per_unit}
                onChange={handleChange}
                required
              />
            </div>
          </SectionCard>
        </div>

        <div className="grid gap-6 xl:grid-cols-[0.86fr_1.14fr]">
          <SectionCard
            title={t(language, { en: "Alerts", km: "ការជូនដំណឹង" })}
            subtitle={t(language, {
              en: "Define how early the system should warn the team about expiring contracts and unpaid invoices.",
              km: "កំណត់ចំនួនថ្ងៃដែលប្រព័ន្ធត្រូវជូនដំណឹងមុនអំពីកិច្ចសន្យាជិតផុតកំណត់ និងវិក្កយបត្រមិនទាន់បង់។"
            })}
          >
            <div className="grid gap-4">
              <FormField
                label={t(language, { en: "Contract Alert Days", km: "ថ្ងៃជូនដំណឹងកិច្ចសន្យា" })}
                name="contract_expiry_alert_days"
                type="number"
                value={form.contract_expiry_alert_days}
                onChange={handleChange}
                required
              />
              <FormField
                label={t(language, { en: "Unpaid Alert Days", km: "ថ្ងៃជូនដំណឹងវិក្កយបត្រមិនទាន់បង់" })}
                name="unpaid_invoice_alert_days"
                type="number"
                value={form.unpaid_invoice_alert_days}
                onChange={handleChange}
                required
              />
              <div className="rounded-[28px] border border-sand-200 bg-sand-50 p-5">
                <p className="text-sm font-semibold text-ink-900">
                  {t(language, { en: "Current alert policy", km: "គោលការណ៍ជូនដំណឹងបច្ចុប្បន្ន" })}
                </p>
                <p className="mt-3 text-sm leading-7 text-ink-600 [overflow-wrap:anywhere]">
                  {t(language, {
                    en: `Contracts warn ${form.contract_expiry_alert_days} day(s) early and unpaid invoices warn after ${form.unpaid_invoice_alert_days} day(s).`,
                    km: `កិច្ចសន្យានឹងជូនដំណឹងមុន ${form.contract_expiry_alert_days} ថ្ងៃ ហើយវិក្កយបត្រមិនទាន់បង់នឹងជូនដំណឹងក្រោយ ${form.unpaid_invoice_alert_days} ថ្ងៃ។`
                  })}
                </p>
              </div>
            </div>
          </SectionCard>

          <div className="space-y-6">
            <SectionCard
              title={t(language, { en: "Bank Accounts", km: "ព័ត៌មានកុងធនាគារ" })}
              subtitle={t(language, {
                en: "Add the bank details and payment image that should appear on printed invoices and receipts.",
                km: "បន្ថែមព័ត៌មានកុងធនាគារ និងរូបភាពបង់ប្រាក់ដែលត្រូវបង្ហាញលើវិក្កយបត្រ និងឯកសារបោះពុម្ព។"
              })}
            >
              <div className="space-y-4">
                <TextareaField
                  label={t(language, { en: "Bank Account Details", km: "ព័ត៌មានកុងធនាគារ" })}
                  name="bank_account_details"
                  value={form.bank_account_details}
                  onChange={handleChange}
                  rows={6}
                />

                <div className="rounded-[28px] border border-sand-200 bg-sand-50 p-5">
                  <p className="text-sm font-semibold text-ink-900">
                    {t(language, { en: "Preview", km: "មើលជាមុន" })}
                  </p>
                  <p className="mt-3 whitespace-pre-line text-sm leading-7 text-ink-600 [overflow-wrap:anywhere]">
                    {form.bank_account_details ||
                      t(language, {
                        en: "No bank account details yet. Add bank name, account name, account number, or payment instructions here.",
                        km: "មិនទាន់មានព័ត៌មានកុងធនាគារទេ។ អ្នកអាចបន្ថែមឈ្មោះធនាគារ ឈ្មោះគណនី លេខគណនី ឬការណែនាំសម្រាប់បង់ប្រាក់នៅទីនេះ។"
                      })}
                  </p>
                </div>

                <div className="rounded-[28px] border border-sand-200 bg-white p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-ink-900">
                        {t(language, { en: "Bank Image / QR", km: "រូបភាពធនាគារ / QR បង់ប្រាក់" })}
                      </p>
                      <p className="mt-2 text-sm leading-7 text-ink-600">
                        {t(language, {
                          en: "Upload a QR code or bank payment image to show on printed invoices.",
                          km: "Upload រូប QR ឬរូបភាពធនាគារ ដើម្បីឲ្យវាបង្ហាញនៅលើវិក្កយបត្រពេលបោះពុម្ព។"
                        })}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <label
                        htmlFor="bank-payment-image-upload"
                        className="inline-flex cursor-pointer items-center justify-center rounded-2xl bg-brand-500 px-4 py-2.5 text-sm font-semibold leading-tight text-white transition hover:bg-brand-600"
                      >
                        {t(language, { en: "Upload Image", km: "បញ្ចូលរូបភាព" })}
                      </label>
                      {form.bank_payment_image_url ? (
                        <button
                          type="button"
                          onClick={handleBankImageRemove}
                          className="rounded-2xl border border-rose-200 px-4 py-2.5 text-sm font-semibold leading-tight text-rose-600 transition hover:bg-rose-50"
                        >
                          {t(language, { en: "Remove", km: "លុបចេញ" })}
                        </button>
                      ) : null}
                    </div>
                  </div>

                  <input
                    id="bank-payment-image-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleBankImageUpload}
                    className="sr-only"
                  />

                  {form.bank_payment_image_url ? (
                    <div className="mt-4 rounded-[24px] border border-sand-200 bg-sand-50 p-4">
                      <div className="flex min-h-[220px] items-center justify-center overflow-hidden rounded-[20px] bg-white p-4">
                        <img
                          src={form.bank_payment_image_url}
                          alt={t(language, { en: "Bank payment preview", km: "មើលរូបភាពធនាគារ ឬ QR ជាមុន" })}
                          className="max-h-56 w-full object-contain"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 rounded-[24px] border border-dashed border-sand-300 bg-sand-50 px-5 py-8 text-center text-sm leading-7 text-ink-500">
                      {t(language, {
                        en: "No bank image uploaded yet. Recommended for QR, ABA, ACLEDA, or payment instruction image.",
                        km: "មិនទាន់មានរូបភាពធនាគារ ឬ QR នៅឡើយទេ។ វាសាកសមសម្រាប់ QR, ABA, ACLEDA ឬរូបភាពណែនាំការទូទាត់។"
                      })}
                    </div>
                  )}

                  <p className="mt-3 text-xs leading-6 text-ink-500">
                    {t(language, {
                      en: "Recommended: PNG or JPG, maximum 3 MB.",
                      km: "ណែនាំ: PNG ឬ JPG ទំហំអតិបរមា 3 MB។"
                    })}
                  </p>
                </div>
              </div>
            </SectionCard>

            <SectionCard
              title={t(language, { en: "Receipt Footer", km: "អត្ថបទខាងក្រោមវិក្កយបត្រ" })}
              subtitle={t(language, {
                en: "Add a reusable note for printed invoices and receipts.",
                km: "បន្ថែមអត្ថបទខាងក្រោមដែលអាចប្រើឡើងវិញសម្រាប់វិក្កយបត្របោះពុម្ព។"
              })}
            >
              <div className="space-y-4">
                <TextareaField
                  label={t(language, { en: "Footer Note", km: "កំណត់សម្គាល់ខាងក្រោម" })}
                  name="receipt_footer"
                  value={form.receipt_footer}
                  onChange={handleChange}
                />
                <div className="rounded-[28px] border border-sand-200 bg-sand-50 p-5">
                  <p className="text-sm font-semibold text-ink-900">
                    {t(language, { en: "Preview", km: "មើលជាមុន" })}
                  </p>
                  <p className="mt-3 text-sm leading-7 text-ink-600 [overflow-wrap:anywhere]">
                    {form.receipt_footer ||
                      t(language, {
                        en: "No footer note yet. You can add payment policy, thank-you message, or support contact here.",
                        km: "មិនទាន់មានអត្ថបទខាងក្រោមទេ។ អ្នកអាចបន្ថែមគោលការណ៍ទូទាត់ សារអរគុណ ឬព័ត៌មានទំនាក់ទំនងនៅទីនេះ។"
                      })}
                  </p>
                </div>
              </div>
            </SectionCard>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-2xl bg-ink-900 px-5 py-3 text-sm font-semibold leading-tight text-white transition hover:bg-ink-800 disabled:opacity-70"
          >
            {submitting
              ? t(language, { en: "Saving...", km: "កំពុងរក្សាទុក..." })
              : t(language, { en: "Save All Changes", km: "រក្សាទុកការផ្លាស់ប្តូរទាំងអស់" })}
          </button>
        </div>
      </form>
    </div>
  );
}
