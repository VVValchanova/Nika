/** Placeholder rows with a shimmer that travels in the direction of the line. */
export function Skeleton({ rows = 3, label = "Зареждане" }: { rows?: number; label?: string }) {
  return <div className="skeleton" role="status" aria-label={label}>
    {Array.from({ length: rows }, (_, index) => <i key={index}/>)}
  </div>;
}
