export default function EmptyState({ title, description }) {
  return (
    <div className="app-empty-state rounded-[28px] border border-dashed border-ink-200 bg-white/80 p-10 text-center shadow-panel">
      <h3 className="text-lg font-semibold text-ink-900">{title}</h3>
      <p className="mt-2 text-sm text-ink-500">{description}</p>
    </div>
  );
}
