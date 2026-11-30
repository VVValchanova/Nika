/*
 * EmptyState / ErrorState — a still thread illustration, one kind sentence and one action.
 * Empty: the thread ends at a lone station. Error: the thread has a gap.
 */
import type { ReactNode } from "react";

export function EmptyState({ title, children, action, kind = "empty" }: {
  title: string; children?: ReactNode; action?: ReactNode; kind?: "empty" | "error";
}) {
  return <section className={`empty-state es-${kind}`} role={kind === "error" ? "alert" : undefined}>
    <svg viewBox="0 0 220 64" aria-hidden="true" className="es-art">
      <defs><linearGradient id={`es-${kind}`} x1="0" x2="1"><stop offset="0" stopColor="var(--thread-1)"/>
        <stop offset=".55" stopColor="var(--thread-2)"/><stop offset="1" stopColor="var(--thread-3)"/></linearGradient></defs>
      {kind === "error" ? <>
        <path d="M8 44 C48 44 56 20 92 20" stroke={`url(#es-${kind})`}/><path d="M128 20 C164 20 172 44 212 44" stroke={`url(#es-${kind})`}/>
        <circle cx="8" cy="44" r="5"/><circle cx="212" cy="44" r="5"/>
      </> : <>
        <path d="M8 44 C60 44 70 20 130 20 H176" stroke={`url(#es-${kind})`}/>
        <path d="M176 20 H212" className="es-dash"/>
        <circle cx="8" cy="44" r="5"/><circle cx="176" cy="20" r="6" className="es-end"/>
      </>}
    </svg>
    <h2>{title}</h2>
    {children && <p>{children}</p>}
    {action && <div className="es-action">{action}</div>}
  </section>;
}
