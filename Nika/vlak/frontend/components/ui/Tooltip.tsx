/*
 * Tooltip — a short hint shown on hover and on keyboard focus (CSS only), linked to the
 * trigger with aria-describedby so screen readers hear it too.
 */
import { useId, type ReactElement, cloneElement } from "react";

export function Tooltip({ text, children }: { text: string; children: ReactElement<{ "aria-describedby"?: string }> }) {
  const id = useId();
  return <span className="tooltip-anchor">
    {cloneElement(children, { "aria-describedby": id })}
    <span role="tooltip" id={id} className="tooltip">{text}</span>
  </span>;
}
