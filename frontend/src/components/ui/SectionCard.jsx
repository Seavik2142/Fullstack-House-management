export default function SectionCard({ title, subtitle, children, actions }) {
  return (
    <section className="app-surface rounded-[28px] border border-white/70 bg-white/85 p-5 shadow-panel backdrop-blur">
      {(title || actions) ? (
        <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0 flex-1">
            {title ? (
              <h2 className="text-xl font-semibold leading-tight text-ink-900 [text-wrap:balance]" title={title}>
                {title}
              </h2>
            ) : null}
            {subtitle ? (
              <p
                className="mt-1 max-w-[68ch] text-sm leading-7 text-ink-500 [text-wrap:pretty]"
                title={subtitle}
              >
                {subtitle}
              </p>
            ) : null}
          </div>
          {actions ? <div className="flex shrink-0 flex-wrap gap-3">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}
