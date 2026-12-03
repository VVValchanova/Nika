"use client";
/*
 * RouteThread — a journey drawn as one vertical thread with stop nodes (keeps `.station-timeline`).
 * Passed segment solid, upcoming dashed, the current stop glows, a delayed stretch turns amber.
 * The thread draws itself once on mount (scaleY); instant under reduced motion.
 */
import { motion, useReducedMotion } from "motion/react";

export type Stop = { name: string; time?: string; passed?: boolean; current?: boolean; delayed?: boolean; note?: string };

export function RouteThread({ stops, label }: { stops: Stop[]; label?: string }) {
  const reduce = useReducedMotion();
  return <ol className="station-timeline route-thread" aria-label={label}>
    <motion.span className="rt-line" aria-hidden="true" initial={reduce ? false : { scaleY: 0 }} animate={{ scaleY: 1 }}
      transition={{ duration: .7, ease: [.16, 1, .3, 1] }}/>
    {stops.map((stop, index) => <li key={`${stop.name}-${index}`} data-passed={stop.passed || undefined}
      data-current={stop.current || undefined} data-delayed={stop.delayed || undefined}
      data-end={index === 0 || index === stops.length - 1 || undefined}>
      <span className="rt-node" aria-hidden="true"/>
      <strong>{stop.name}</strong>
      {stop.note && <small>{stop.note}</small>}
      {stop.time && <time>{stop.time}</time>}
    </li>)}
  </ol>;
}
