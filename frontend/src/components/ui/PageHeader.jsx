import { useLanguage } from "../../context/LanguageContext.jsx";
import { t } from "../../utils/i18n.js";

export default function PageHeader({ title, subtitle, actions }) {
  const { language } = useLanguage();

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <p className="text-sm uppercase tracking-[0.28em] text-brand-600">
          {t(language, { en: "Admin", km: "គ្រប់គ្រង" })}
        </p>
        <h1 className="font-khmer text-3xl font-bold leading-tight text-ink-900 [overflow-wrap:anywhere]">
          {title}
        </h1>
        {subtitle ? <p className="mt-2 text-sm leading-7 text-ink-500 [overflow-wrap:anywhere]">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
    </div>
  );
}
