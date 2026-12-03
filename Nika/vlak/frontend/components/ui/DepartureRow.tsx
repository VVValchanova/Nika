/*
 * DepartureRow — one train on the departure board: big tabular times joined by a route
 * thread, duration, transfers, price and a status chip. `children` is the expanded detail.
 * The price block keeps `.result-action` for the browser tests.
 */
import type { ReactNode } from "react";
import { delayChip, StatusChip } from "./StatusChip";

export type Departure = {
  leave: string; arrive: string; from: string; to: string; nextDay?: boolean; minutes: number;
  transfers: number; price: string; delay?: number; trains: string;
};

export function DepartureRow({ trip, action, children, selected }: {
  trip: Departure; action?: ReactNode; children?: ReactNode; selected?: boolean;
}) {
  const hours = Math.floor(trip.minutes / 60), minutes = trip.minutes % 60;
  return <article className="departure-row" data-selected={selected || undefined} data-delayed={trip.delay ? true : undefined}>
    <div className="dr-main">
      <div className="dr-times">
        <span className="dr-time"><time>{trip.leave}</time><small>{trip.from}</small></span>
        <span className="dr-thread" aria-hidden="true"><i/><b/><i/></span>
        <span className="dr-time dr-end"><time>{trip.arrive}{trip.nextDay && <sup> +1 ден</sup>}</time><small>{trip.to}</small></span>
      </div>
      <div className="dr-meta">
        <span className="dr-duration">{hours ? `${hours} ч ` : ""}{minutes} мин</span>
        <StatusChip size="sm" tone="neutral">{trip.transfers ? `${trip.transfers} прекачване` : "Директен"}</StatusChip>
        {delayChip(trip.delay)}
        <code className="dr-train">{trip.trains}</code>
      </div>
      {action && <div className="result-action dr-action"><span className="dr-price">{trip.price}</span><small>2 клас</small>{action}</div>}
    </div>
    {children}
  </article>;
}
