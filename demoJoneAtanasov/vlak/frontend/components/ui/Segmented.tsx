"use client";
/*
 * Segmented — a radiogroup drawn as a pill with a sliding thumb (shared layout animation).
 * Used for the theme control („Тема“) and filters. Native radios keep it keyboard-operable.
 */
import { motion } from "motion/react";
import { useId, type ReactNode } from "react";

export function Segmented<T extends string>({ label, value, options, onChange, size = "md", hideLabels }: {
  label: string; value: T; options: { value: T; label: string; icon?: ReactNode }[];
  onChange: (value: T) => void; size?: "sm" | "md"; hideLabels?: boolean;
}) {
  const group = useId();
  return <div className={`segmented seg-${size}`} role="radiogroup" aria-label={label}>
    {options.map(option => <label key={option.value} title={hideLabels ? option.label : undefined}
      data-checked={option.value === value || undefined}>
      <input type="radio" name={group} value={option.value} checked={option.value === value} aria-label={option.label}
        onChange={() => onChange(option.value)}/>
      {option.value === value && <motion.span className="seg-thumb" layoutId={`${group}-thumb`}
        transition={{ type: "spring", stiffness: 380, damping: 30 }}/>}
      <span className="seg-content">{option.icon}{!hideLabels && <span>{option.label}</span>}</span>
    </label>)}
  </div>;
}
