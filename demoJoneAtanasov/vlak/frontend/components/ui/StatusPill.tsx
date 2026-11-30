import { CircleCheck, CircleX, Clock3, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

export type Tone = "ok" | "warn" | "bad" | "info" | "neutral";
const icons = { ok: CircleCheck, warn: TriangleAlert, bad: CircleX, info: Info, neutral: Clock3 };

/** Status is never colour alone: every pill carries an icon and text. */
export function StatusPill({ tone = "neutral", children, icon = true }: { tone?: Tone; children: ReactNode; icon?: boolean }) {
  const Icon = icons[tone];
  return <span className={`status-pill tone-${tone}`}>{icon && <Icon size={14} aria-hidden="true"/>}{children}</span>;
}

export function delayPill(delay: number | undefined) {
  if (delay === undefined) return null;
  return delay > 0 ? <StatusPill tone="warn">Закъснение {delay} мин</StatusPill> : <StatusPill tone="ok">Навреме</StatusPill>;
}
