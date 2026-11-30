import type { ReactNode } from "react";

/** A small rail-line illustration, a sentence and one helpful action. */
export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return <section className="empty-state">
    <svg viewBox="0 0 160 48" aria-hidden="true">
      <path d="M4 34 H56 C70 34 74 14 88 14 H156" />
      <circle cx="4" cy="34" r="4"/><circle cx="156" cy="14" r="4"/>
      <circle className="empty-state-end" cx="88" cy="14" r="5"/>
    </svg>
    <h2>{title}</h2>
    {children && <p>{children}</p>}
    {action}
  </section>;
}
