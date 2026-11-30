/*
 * StatusChip — status is never colour alone: every chip has an icon and words.
 * Tones map to the semantic status tokens (on time, delay, cancelled/invalid, info).
 */
import { CircleCheck, CircleX, Info, TriangleAlert, Clock3 } from "lucide-react";
import type { ReactNode } from "react";

export type Tone = "ok" | "delay" | "bad" | "info" | "neutral";
const icons = { ok: CircleCheck, delay: TriangleAlert, bad: CircleX, info: Info, neutral: Clock3 };

export function StatusChip({ tone = "neutral", children, size = "md" }: { tone?: Tone; children: ReactNode; size?: "sm" | "md" }) {
  const Icon = icons[tone];
  return <span className={`status-chip tone-${tone} chip-${size}`}><Icon size={size === "sm" ? 13 : 15} aria-hidden="true"/>{children}</span>;
}

export function delayChip(delay: number | undefined) {
  if (delay === undefined) return null;
  return delay > 0 ? <StatusChip tone="delay">Закъснение +{delay} мин</StatusChip> : <StatusChip tone="ok">Навреме</StatusChip>;
}
