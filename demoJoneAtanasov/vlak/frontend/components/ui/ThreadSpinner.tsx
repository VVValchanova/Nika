/* ThreadSpinner — a short glowing segment running round a ring; the loading state of buttons. */
export function ThreadSpinner({ label }: { label?: string }) {
  return <svg className="thread-spinner" viewBox="0 0 24 24" role={label ? "status" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
    <circle cx="12" cy="12" r="9" className="ts-track"/><circle cx="12" cy="12" r="9" className="ts-head" pathLength="100"/>
  </svg>;
}
