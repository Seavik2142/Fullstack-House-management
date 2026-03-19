import { useLanguage } from "../../context/LanguageContext.jsx";
import { t } from "../../utils/i18n.js";

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  confirming = false,
  intent = "danger",
  onConfirm,
  onClose
}) {
  const { language } = useLanguage();

  if (!open) {
    return null;
  }

  const confirmButtonClass =
    intent === "danger"
      ? "bg-rose-500 text-white hover:bg-rose-600"
      : "bg-brand-500 text-white hover:bg-brand-600";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/45 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[32px] border border-white/80 bg-white p-6 shadow-panel">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-brand-600">
            {t(language, { en: "Confirmation", km: "សារបញ្ជាក់" })}
          </p>
          <h3 className="mt-2 text-2xl font-semibold leading-tight text-ink-900">{title}</h3>
          <p className="mt-3 text-sm leading-7 text-ink-500 [text-wrap:pretty]">{description}</p>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={confirming}
            className="rounded-2xl border border-ink-200 px-4 py-3 text-sm font-medium leading-tight text-ink-700 transition hover:border-ink-300 disabled:opacity-60"
          >
            {cancelLabel || t(language, { en: "Cancel", km: "បោះបង់" })}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={confirming}
            className={`rounded-2xl px-5 py-3 text-sm font-semibold leading-tight transition disabled:opacity-60 ${confirmButtonClass}`}
          >
            {confirming
              ? t(language, { en: "Processing...", km: "កំពុងដំណើរការ..." })
              : confirmLabel || t(language, { en: "Confirm", km: "យល់ព្រម" })}
          </button>
        </div>
      </div>
    </div>
  );
}
