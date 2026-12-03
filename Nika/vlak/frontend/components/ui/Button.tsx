/*
 * Button — primary is a white (ink in light theme) pill whose icon disc slides on hover;
 * secondary is a glass pill; ghost and danger for quiet and destructive actions.
 * Press scales to .97; loading shows the ThreadSpinner and keeps the label for readers.
 */
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ThreadSpinner } from "./ThreadSpinner";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "md" | "lg" | "xl";
  icon?: ReactNode;
  loading?: boolean;
};

export function buttonClass(variant: Props["variant"] = "primary", size: Props["size"] = "md", extra = "") {
  return ["button", `button-${variant}`, size !== "md" ? `button-${size}` : "", extra].filter(Boolean).join(" ");
}

export function Button({ variant = "primary", size = "md", icon, loading, className = "", children, disabled, type = "button", ...rest }: Props) {
  return <button type={type} className={buttonClass(variant, size, className)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
    {icon && <span className="button-icon" aria-hidden="true">{loading ? <ThreadSpinner/> : icon}</span>}
    {!icon && loading && <ThreadSpinner/>}
    <span className="button-label">{children}</span>
  </button>;
}
