"use client";
/*
 * SplitFlap — departure-board numbers. Only characters that actually change flip
 * (times, platforms, delays), each cell folding down once. Instant under reduced motion.
 */
import { useReducedMotion } from "motion/react";

export function SplitFlap({ value, className = "", label }: { value: string; className?: string; label?: string }) {
  const reduce = useReducedMotion();
  return <span className={`split-flap ${className}`} aria-label={label}>
    <span className="sr-only">{value}</span>
    {Array.from(value).map((character, index) =>
      <span aria-hidden="true" key={`${index}-${character}`} className="flap-cell" data-still={reduce || undefined}
        data-sep={/[0-9]/.test(character) ? undefined : true}>{character}</span>)}
  </span>;
}
