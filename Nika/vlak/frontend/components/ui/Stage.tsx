/* Stage — the full-bleed rounded frame that hosts the hero and the closing call to action. */
import type { ReactNode } from "react";

export function Stage({ children, className = "", label, calm = false }: { children: ReactNode; className?: string; label?: string; calm?: boolean }) {
  return <section className={`stage ${calm ? "stage-calm" : ""} ${className}`} aria-labelledby={label}>
    <div className="stage-horizon" aria-hidden="true"/>
    {children}
  </section>;
}
