/** Pulsing „ЖИВО“ marker for live data. The pulse is static under reduced motion. */
export function LiveDot({ label = "Живо" }: { label?: string }) {
  return <span className="live-dot"><i aria-hidden="true"/>{label}</span>;
}
