import { CircleAlert } from "lucide-react";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

/** Large field: label above, accent focus glow, error below with an icon. */
export function Field({ label, error, hint, ...input }: InputHTMLAttributes<HTMLInputElement> & {
  label: string; error?: string; hint?: ReactNode;
}) {
  return <label className="field">{label}<input aria-invalid={error ? true : undefined} {...input}/>
    {hint && <small>{hint}</small>}
    {error && <span className="field-error"><CircleAlert size={15} aria-hidden="true"/>{error}</span>}
  </label>;
}

export function SelectField({ label, children, ...select }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return <label className="field">{label}<select {...select}>{children}</select></label>;
}

export function DateField(props: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <Field type="date" {...props}/>;
}
