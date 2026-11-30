import type { ButtonHTMLAttributes } from "react";
import { Loader } from "./Loader";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "md" | "lg";
  loading?: boolean;
};

export function Button({ variant = "primary", size = "md", loading, className = "", children, disabled, ...rest }: Props) {
  const classes = [variant === "primary" ? "" : variant, size === "lg" ? "button-lg" : "", className].filter(Boolean).join(" ");
  return <button className={classes || undefined} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
    {loading && <Loader label=""/>}{children}
  </button>;
}
