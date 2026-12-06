/**
 * The Ledger's signature element: a real source statement, set large, with the file, line and column that
 * produced it and, when known, the module it resolves to. Used wherever one relationship is shown.
 */
export function StatementBlock({
  text,
  location,
  resolvesTo,
  label,
  className = "",
}: {
  text: string;
  /** `file:line:column` */
  location: string;
  resolvesTo?: string | null;
  label?: string;
  className?: string;
}) {
  return (
    <figure className={`m-0 border-l-2 border-ink pl-5 ${className}`}>
      {label && <p className="am-eyebrow mb-3">{label}</p>}
      <pre className="m-0 overflow-x-auto whitespace-pre-wrap break-words font-mono text-[15px] leading-snug text-ink sm:text-[17px] lg:text-[18px]">
        <code>{text}</code>
      </pre>
      <figcaption className="mt-3 break-words font-mono text-[13px] leading-relaxed text-muted">
        {location}
        {resolvesTo && (
          <>
            <br />
            resolves to <span className="text-ink">{resolvesTo}</span>
          </>
        )}
      </figcaption>
    </figure>
  );
}
