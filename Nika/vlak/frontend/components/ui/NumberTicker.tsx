"use client";
/*
 * NumberTicker — real numbers only (prices, counts). The final value is always in the DOM;
 * the roll is a short visual on top and is skipped under reduced motion.
 */
import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

export function NumberTicker({ value, format = (n: number) => String(Math.round(n)), className = "" }: {
  value: number; format?: (value: number) => string; className?: string;
}) {
  const node = useRef<HTMLSpanElement>(null);
  const last = useRef(value);
  const reduce = useReducedMotion();
  useEffect(() => {
    const element = node.current;
    if (!element || reduce || last.current === value) { last.current = value; return; }
    const controls = animate(last.current, value, { duration: .5, ease: [.16, 1, .3, 1],
      onUpdate: current => { element.textContent = format(current); } });
    last.current = value;
    return () => { controls.stop(); element.textContent = format(value); };
  }, [value, reduce, format]);
  return <span ref={node} className={`number-ticker ${className}`}>{format(value)}</span>;
}
