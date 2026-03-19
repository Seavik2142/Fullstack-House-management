import { useLanguage } from "../../context/LanguageContext.jsx";
import { useTheme } from "../../context/ThemeContext.jsx";
import { translateEnum } from "../../utils/i18n.js";

const lightStatusStyles = {
  available: "bg-emerald-100 text-emerald-700",
  occupied: "bg-sky-100 text-sky-700",
  reserved: "bg-amber-100 text-amber-700",
  maintenance: "bg-rose-100 text-rose-700",
  active: "bg-emerald-100 text-emerald-700",
  expired: "bg-slate-100 text-slate-700",
  terminated: "bg-rose-100 text-rose-700",
  pending: "bg-amber-100 text-amber-700",
  unpaid: "bg-rose-100 text-rose-700",
  partial: "bg-amber-100 text-amber-700",
  paid: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-slate-100 text-slate-700",
  cash: "bg-brand-100 text-brand-700",
  bank_transfer: "bg-sky-100 text-sky-700",
  qr: "bg-violet-100 text-violet-700",
  admin: "bg-brand-100 text-brand-700",
  staff: "bg-slate-100 text-slate-700",
  inactive: "bg-slate-100 text-slate-700",
  male: "bg-sky-100 text-sky-700",
  female: "bg-pink-100 text-pink-700",
  other: "bg-violet-100 text-violet-700"
};

const darkStatusStyles = {
  available: "border border-emerald-400/25 bg-emerald-500/16 text-emerald-200",
  occupied: "border border-sky-400/25 bg-sky-500/16 text-sky-200",
  reserved: "border border-amber-400/25 bg-amber-500/16 text-amber-200",
  maintenance: "border border-rose-400/25 bg-rose-500/16 text-rose-200",
  active: "border border-emerald-400/25 bg-emerald-500/16 text-emerald-200",
  expired: "border border-slate-400/25 bg-slate-500/18 text-slate-200",
  terminated: "border border-rose-400/25 bg-rose-500/16 text-rose-200",
  pending: "border border-amber-400/25 bg-amber-500/16 text-amber-200",
  unpaid: "border border-rose-400/25 bg-rose-500/16 text-rose-200",
  partial: "border border-amber-400/25 bg-amber-500/16 text-amber-200",
  paid: "border border-emerald-400/25 bg-emerald-500/16 text-emerald-200",
  cancelled: "border border-slate-400/25 bg-slate-500/18 text-slate-200",
  cash: "border border-teal-400/25 bg-teal-500/16 text-teal-200",
  bank_transfer: "border border-sky-400/25 bg-sky-500/16 text-sky-200",
  qr: "border border-violet-400/25 bg-violet-500/16 text-violet-200",
  admin: "border border-teal-400/25 bg-teal-500/16 text-teal-200",
  staff: "border border-slate-400/25 bg-slate-500/18 text-slate-200",
  inactive: "border border-slate-400/25 bg-slate-500/18 text-slate-200",
  male: "border border-sky-400/25 bg-sky-500/16 text-sky-200",
  female: "border border-pink-400/25 bg-pink-500/16 text-pink-200",
  other: "border border-violet-400/25 bg-violet-500/16 text-violet-200"
};

export default function StatusBadge({ status }) {
  const { language } = useLanguage();
  const { isDark } = useTheme();
  const label = translateEnum(language, status);
  const badgeSizeClass =
    language === "km"
      ? "px-3.5 py-1.5 text-sm leading-[1.55]"
      : "px-3 py-1 text-xs leading-5";

  const palette = isDark ? darkStatusStyles : lightStatusStyles;
  const fallbackStyle = isDark
    ? "border border-slate-400/25 bg-slate-500/18 text-slate-200"
    : "bg-ink-100 text-ink-700";

  return (
    <span
      title={label}
      className={`inline-flex min-h-[2rem] max-w-full items-center rounded-full font-semibold ${badgeSizeClass} ${
        palette[status] || fallbackStyle
      }`}
    >
      <span className="block truncate whitespace-nowrap align-middle">{label}</span>
    </span>
  );
}
