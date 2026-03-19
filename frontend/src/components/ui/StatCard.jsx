import { useLanguage } from "../../context/LanguageContext.jsx";

export default function StatCard({ label, value, hint, tone = "default" }) {
  const { language } = useLanguage();
  const toneClass =
    tone === "accent"
      ? "bg-brand-500 text-white"
      : tone === "warning"
        ? "bg-sand-100 text-ink-900"
        : "bg-white text-ink-900";
  const toneKey = tone === "accent" ? "brand" : tone === "warning" ? "amber" : "neutral";
  const metaLabelClass =
    language === "km"
      ? "text-sm font-semibold opacity-80"
      : "text-sm font-semibold uppercase tracking-[0.18em] opacity-80";

  return (
    <div
      data-tone={toneKey}
      className={`app-stat-card rounded-[28px] border border-white/70 p-5 shadow-panel ${toneClass}`}
    >
      <p className={metaLabelClass}>{label}</p>
      <h3 className="mt-3 text-3xl font-bold">{value}</h3>
      {hint ? <p className="mt-2 text-sm opacity-80">{hint}</p> : null}
    </div>
  );
}
