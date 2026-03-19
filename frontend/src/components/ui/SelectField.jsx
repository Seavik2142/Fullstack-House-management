import { useLanguage } from "../../context/LanguageContext.jsx";
import { t } from "../../utils/i18n.js";

export default function SelectField({ label, name, value, onChange, options, required = false }) {
  const { language } = useLanguage();

  return (
    <label className="block min-w-0">
      <span
        className="mb-2 block text-sm font-medium leading-6 text-ink-700 [text-wrap:pretty]"
        title={label}
      >
        {label}
        {required ? <span className="ml-1 text-rose-500">*</span> : null}
      </span>
      <select
        name={name}
        value={value ?? ""}
        onChange={onChange}
        className="app-input w-full min-w-0 rounded-2xl border border-ink-200 bg-white px-4 py-3 text-sm leading-6 text-ink-900 outline-none transition focus:border-brand-500"
      >
        <option value="">{t(language, { en: "Select", km: "ជ្រើសរើស" })}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
