import { useLanguage } from "../../context/LanguageContext.jsx";
import { t } from "../../utils/i18n.js";

export default function ErrorState({ message, onRetry }) {
  const { language } = useLanguage();

  return (
    <div className="rounded-[28px] border border-rose-200 bg-rose-50 p-6 text-rose-700 shadow-panel">
      <h3 className="text-lg font-semibold">
        {t(language, { en: "Something went wrong", km: "មានបញ្ហាមួយកើតឡើង" })}
      </h3>
      <p className="mt-2 text-sm">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-2xl bg-rose-600 px-4 py-2 text-sm font-medium text-white"
        >
          {t(language, { en: "Retry", km: "ព្យាយាមម្តងទៀត" })}
        </button>
      ) : null}
    </div>
  );
}
