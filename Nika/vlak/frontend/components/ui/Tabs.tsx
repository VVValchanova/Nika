"use client";
/*
 * Tabs — a tablist whose active pill slides between tabs (shared layout animation).
 * Arrow keys move between tabs, as the ARIA tabs pattern expects.
 */
import { motion } from "motion/react";
import { useId, type KeyboardEvent } from "react";

export function Tabs<T extends string>({ label, value, tabs, onChange }: {
  label: string; value: T; tabs: { value: T; label: string }[]; onChange: (value: T) => void;
}) {
  const id = useId();
  function key(event: KeyboardEvent<HTMLDivElement>) {
    const index = tabs.findIndex(tab => tab.value === value);
    const next = event.key === "ArrowRight" ? index + 1 : event.key === "ArrowLeft" ? index - 1 : -2;
    if (next === -2) return;
    event.preventDefault();
    const target = tabs[(next + tabs.length) % tabs.length];
    onChange(target.value);
    requestAnimationFrame(() => document.getElementById(`${id}-${target.value}`)?.focus());
  }
  return <div className="tabs" role="tablist" aria-label={label} onKeyDown={key}>
    {tabs.map(tab => <button key={tab.value} id={`${id}-${tab.value}`} type="button" role="tab"
      aria-selected={tab.value === value} tabIndex={tab.value === value ? 0 : -1} onClick={() => onChange(tab.value)}>
      {tab.value === value && <motion.span className="tab-pill" layoutId={`${id}-pill`} transition={{ type: "spring", stiffness: 380, damping: 30 }}/>}
      <span>{tab.label}</span>
    </button>)}
  </div>;
}
