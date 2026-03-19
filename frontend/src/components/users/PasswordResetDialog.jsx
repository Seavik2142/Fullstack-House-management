import { useLanguage } from "../../context/LanguageContext.jsx";
import { t, translateEnum } from "../../utils/i18n.js";

export default function PasswordResetDialog({
  open,
  user,
  form,
  error,
  submitting,
  onChange,
  onClose,
  onSubmit
}) {
  const { language } = useLanguage();

  if (!open || !user) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/45 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-[32px] border border-white/80 bg-white p-6 shadow-panel">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className={language === "km" ? "text-sm font-semibold text-brand-600" : "text-sm uppercase tracking-[0.28em] text-brand-600"}>
              {t(language, { en: "Security", km: "សុវត្ថិភាព" })}
            </p>
            <h3 className="mt-2 text-2xl font-semibold leading-tight text-ink-900">
              {t(language, { en: "Reset Password", km: "កំណត់ពាក្យសម្ងាត់ថ្មី" })}
            </h3>
            <p className="mt-2 text-sm leading-7 text-ink-500 [text-wrap:pretty]">
              {t(language, {
                en: "Create a new password for this account.",
                km: "បង្កើតពាក្យសម្ងាត់ថ្មីសម្រាប់គណនីនេះ។"
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-ink-200 px-3 py-2 text-sm font-medium leading-tight text-ink-600 transition hover:border-ink-300 hover:text-ink-900"
          >
            {t(language, { en: "Close", km: "បិទ" })}
          </button>
        </div>

        <div className="app-soft-panel mt-5 rounded-3xl border border-sand-200 bg-sand-50 p-4">
          <p className="text-lg font-semibold leading-tight text-ink-900 [overflow-wrap:anywhere]">{user.full_name}</p>
          <p className="mt-1 truncate text-sm text-ink-500">@{user.username}</p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium text-ink-600">
            <span className="app-inline-chip rounded-full bg-white px-3 py-1">{translateEnum(language, user.role)}</span>
            <span className="app-inline-chip rounded-full bg-white px-3 py-1">
              {user.is_active
                ? t(language, { en: "Active account", km: "គណនីសកម្ម" })
                : t(language, { en: "Inactive account", km: "គណនីអសកម្ម" })}
            </span>
          </div>
        </div>

        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block min-w-0">
              <span className="mb-2 block text-sm font-medium leading-6 text-ink-700 [text-wrap:pretty]">
                {t(language, { en: "New Password", km: "ពាក្យសម្ងាត់ថ្មី" })}
                <span className="ml-1 text-rose-500">*</span>
              </span>
              <input
                type="password"
                name="new_password"
                value={form.new_password}
                onChange={onChange}
                autoComplete="new-password"
                className="w-full min-w-0 rounded-2xl border border-ink-200 bg-white px-4 py-3 text-sm leading-6 text-ink-900 outline-none transition focus:border-brand-500"
              />
            </label>

            <label className="block min-w-0">
              <span className="mb-2 block text-sm font-medium leading-6 text-ink-700 [text-wrap:pretty]">
                {t(language, { en: "Confirm Password", km: "បញ្ជាក់ពាក្យសម្ងាត់" })}
                <span className="ml-1 text-rose-500">*</span>
              </span>
              <input
                type="password"
                name="confirm_password"
                value={form.confirm_password}
                onChange={onChange}
                autoComplete="new-password"
                className="w-full min-w-0 rounded-2xl border border-ink-200 bg-white px-4 py-3 text-sm leading-6 text-ink-900 outline-none transition focus:border-brand-500"
              />
            </label>
          </div>

          <p className="text-sm leading-7 text-ink-500">
            {t(language, {
              en: "Password must be at least 6 characters.",
              km: "ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច 6 តួអក្សរ។"
            })}
          </p>

          {error ? <div className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-ink-200 px-4 py-3 text-sm font-medium leading-tight text-ink-700 transition hover:border-ink-300"
            >
              {t(language, { en: "Cancel", km: "បោះបង់" })}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-2xl bg-brand-500 px-5 py-3 text-sm font-semibold leading-tight text-white transition hover:bg-brand-600 disabled:opacity-70"
            >
              {submitting
                ? t(language, { en: "Saving...", km: "កំពុងរក្សាទុក..." })
                : t(language, { en: "Save New Password", km: "រក្សាទុកពាក្យសម្ងាត់ថ្មី" })}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
