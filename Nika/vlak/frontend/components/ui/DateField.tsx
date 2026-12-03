"use client";
/*
 * DateField — „Днес“ / „Утре“ quick pills plus the native date input (label „Дата“).
 * An empty value means "today", exactly as the planner logic expects.
 */
import { localDate } from "../../lib/api";

function tomorrow() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Sofia" }).format(new Date(Date.now() + 86_400_000));
}

export function DateField({ value, onChange, compact }: { value: string; onChange: (value: string) => void; compact?: boolean }) {
  const today = localDate();
  const next = tomorrow();
  const current = value || today;
  return <div className={`date-field ${compact ? "df-compact" : ""}`}>
    <label className="df-input"><span>Дата</span>
      <input name="date" aria-label="Дата" type="date" value={value} min={today} onChange={event => onChange(event.target.value)}/>
    </label>
    {!compact && <div className="df-quick" role="group" aria-label="Бърз избор на дата">
      <button type="button" aria-pressed={current === today} onClick={() => onChange("")}>Днес</button>
      <button type="button" aria-pressed={current === next} onClick={() => onChange(next)}>Утре</button>
    </div>}
  </div>;
}
