export default function TextareaField({ label, name, value, onChange, rows = 4 }) {
  return (
    <label className="block min-w-0">
      <span
        className="mb-2 block text-sm font-medium leading-6 text-ink-700 [text-wrap:pretty]"
        title={label}
      >
        {label}
      </span>
      <textarea
        name={name}
        value={value ?? ""}
        onChange={onChange}
        rows={rows}
        className="app-input w-full min-w-0 rounded-2xl border border-ink-200 bg-white px-4 py-3 text-sm leading-6 text-ink-900 outline-none transition focus:border-brand-500"
      />
    </label>
  );
}
