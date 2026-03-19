import { useLanguage } from "../../context/LanguageContext.jsx";
import { t } from "../../utils/i18n.js";

export default function LoadingState({ label }) {
  const { language } = useLanguage();

  return (
    <div className="flex min-h-[240px] items-center justify-center rounded-[28px] border border-white/70 bg-white/80 shadow-panel">
      <div className="text-center">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-sand-100 border-t-brand-500" />
        <p className="mt-4 text-sm text-ink-500">
          {label || t(language, { en: "Loading...", km: "កំពុងផ្ទុក..." })}
        </p>
      </div>
    </div>
  );
}
