import { useLanguage } from "../../context/LanguageContext.jsx";

export default function SummaryStatCard({ label, value, hint, tone = "bg-white" }) {
  const { language } = useLanguage();
  const toneKey =
    tone === "bg-emerald-50"
      ? "emerald"
      : tone === "bg-sky-50"
        ? "sky"
        : tone === "bg-amber-50"
          ? "amber"
          : tone === "bg-brand-50"
            ? "brand"
            : "neutral";
  const metaLabelClass =
    language === "km"
      ? "text-sm font-semibold text-ink-500"
      : "text-xs font-semibold uppercase tracking-[0.18em] text-ink-500";

  return (
    <div
      data-tone={toneKey}
      className={`app-stat-card flex h-full flex-col rounded-[28px] border border-white/80 p-5 shadow-panel ${tone}`}
    >
      <p className={`${metaLabelClass} truncate leading-snug`} title={String(label)}>
        {label}
      </p>
      <p className="mt-3 whitespace-nowrap text-4xl font-semibold leading-tight text-ink-900" title={String(value)}>
        {value}
      </p>
      {hint ? (
        <p className="mt-2 truncate text-sm leading-6 text-ink-500" title={String(hint)}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
