import { useLanguage } from "../../context/LanguageContext.jsx";
import { t } from "../../utils/i18n.js";
import EmptyState from "./EmptyState.jsx";

export default function DataTable({ columns, rows, emptyTitle }) {
  const { language } = useLanguage();

  if (!rows || rows.length === 0) {
    return (
      <EmptyState
        title={emptyTitle || t(language, { en: "No data found", km: "មិនមានទិន្នន័យ" })}
        description={t(language, {
          en: "Try adjusting filters or adding new records.",
          km: "សូមកែតម្រូវតម្រង ឬបន្ថែមទិន្នន័យថ្មី។"
        })}
      />
    );
  }

  const metaLabelClass =
    language === "km"
      ? "text-sm font-semibold text-ink-500"
      : "text-xs font-semibold uppercase tracking-[0.18em] text-ink-500";

  return (
    <div className="app-table-shell overflow-hidden rounded-[28px] border border-white/70 bg-white shadow-panel">
      <div className="overflow-x-auto">
        <table className="app-table min-w-full table-fixed divide-y divide-ink-100">
          <thead className="bg-sand-50">
            <tr>
              {columns.map((column) => (
                <th key={column.header} className={`px-4 py-3 text-left ${metaLabelClass}`}>
                  <span className="block truncate" title={column.header}>
                    {column.header}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {rows.map((row) => (
              <tr key={row.id || row.invoice_number || JSON.stringify(row)} className="app-table-row align-top">
                {columns.map((column) => (
                  <td
                    key={column.header}
                    className={column.cellClassName || "px-4 py-3 text-sm text-ink-700"}
                  >
                    {column.render ? column.render(row) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
