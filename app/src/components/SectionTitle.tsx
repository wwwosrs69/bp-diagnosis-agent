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
      {eyebrow ? <div className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[color:var(--ink-muted)]">{eyebrow}</div> : null}
      <h2 className="text-lg font-semibold tracking-tight text-[color:var(--ink)] md:text-xl">{title}</h2>
      {detail ? <p className="mt-2 text-sm leading-6 text-[color:var(--ink-soft)]">{detail}</p> : null}
    </div>
  );
}
