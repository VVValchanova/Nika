/*
 * Field / SelectField / TextArea — label above, thread focus ring, hint and an inline
 * error (icon + words) that slides in below. Native controls keep accessible names stable.
 */
import { CircleAlert } from "lucide-react";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

type Extra = { label: ReactNode; hint?: ReactNode; error?: string };

function Wrap({ label, hint, error, children }: Extra & { children: ReactNode }) {
  return <label className="field">
    <span className="field-label">{label}</span>
    {children}
    {hint && <small className="field-hint">{hint}</small>}
    {error && <span className="field-error"><CircleAlert size={16} aria-hidden="true"/>{error}</span>}
  </label>;
}

export function Field({ label, hint, error, ...input }: InputHTMLAttributes<HTMLInputElement> & Extra) {
  return <Wrap label={label} hint={hint} error={error}><input aria-invalid={error ? true : undefined} {...input}/></Wrap>;
}

export function SelectField({ label, hint, error, children, ...select }: SelectHTMLAttributes<HTMLSelectElement> & Extra) {
  return <Wrap label={label} hint={hint} error={error}><select {...select}>{children}</select></Wrap>;
}

export function TextArea({ label, hint, error, ...area }: TextareaHTMLAttributes<HTMLTextAreaElement> & Extra) {
  return <Wrap label={label} hint={hint} error={error}><textarea aria-invalid={error ? true : undefined} {...area}/></Wrap>;
}
