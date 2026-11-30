/*
 * Skeleton — placeholders shaped like the real content (departure rows, passes, lines),
 * with a soft shimmer that runs in the direction of travel.
 */
export function Skeleton({ shape = "rows", count = 3, label = "Зареждане" }: {
  shape?: "rows" | "lines" | "pass"; count?: number; label?: string;
}) {
  return <div className={`skeleton sk-${shape}`} role="status" aria-label={label}>
    {Array.from({ length: count }, (_, index) => <div key={index} className="sk-item">
      {shape === "rows" && <><i className="sk-time"/><i className="sk-thread"/><i className="sk-time"/><i className="sk-price"/></>}
      {shape === "lines" && <i/>}
      {shape === "pass" && <><i className="sk-time"/><i className="sk-thread"/><i className="sk-time"/></>}
    </div>)}
  </div>;
}
