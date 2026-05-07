export function SectionTitle({
  eyebrow,
  title,
  detail,
}: {
  eyebrow?: string;
  title: string;
  detail?: string;
}) {
  return (
    <div>
      {eyebrow ? <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[color:var(--ink-muted)]">{eyebrow}</div> : null}
      <h2 className="text-xl font-semibold tracking-tight text-[color:var(--ink)]">{title}</h2>
      {detail ? <p className="mt-2 text-sm leading-7 text-[color:var(--ink-soft)]">{detail}</p> : null}
    </div>
  );
}
