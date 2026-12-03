"use client";
/*
 * ScanVerdict — the conductor's one strong moment. Valid: the screen floods green and the
 * thread closes into a ring around a check. Used: amber, the thread snaps. Invalid: red,
 * snapped and recoiled. A short vibration where supported. Text is readable from frame one.
 */
import { motion, useReducedMotion } from "motion/react";
import { useEffect, type ReactNode } from "react";

export type Verdict = "valid" | "confirmed" | "used" | "invalid" | "unavailable";
const patterns: Record<Verdict, number[]> = {
  valid: [40], confirmed: [30, 40, 30], used: [80, 60, 80], invalid: [160], unavailable: [160],
};
const ease = [.16, 1, .3, 1] as const;

export function ScanVerdict({ kind, title, children, haptic = true, instant = false }: {
  kind: Verdict; title: string; children?: ReactNode; haptic?: boolean; instant?: boolean;
}) {
  const reduce = useReducedMotion();
  const closed = kind === "valid" || kind === "confirmed";
  useEffect(() => {
    if (!haptic) return;
    try { navigator.vibrate?.(patterns[kind]); } catch { /* vibration is optional */ }
  }, [kind, haptic]);
  return <motion.div className={`scan-verdict verdict-${kind}`} role="status"
    initial={reduce || instant ? false : { clipPath: "circle(0% at 50% 40%)" }}
    animate={reduce || instant ? undefined : { clipPath: "circle(150% at 50% 40%)" }}
    transition={{ duration: .6, ease }}>
    <svg className="sv-mark" viewBox="0 0 120 120" aria-hidden="true">
      {closed ? <>
        <motion.circle cx="60" cy="60" r="46" className="sv-thread" initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }} transition={{ duration: .8, ease, delay: .15 }}/>
        <motion.path d="M40 61 L54 75 L82 46" className="sv-glyph" initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }} transition={{ duration: .4, ease, delay: .7 }}/>
      </> : <>
        <motion.path d="M8 60 H50" className="sv-thread" initial={reduce ? false : { x: 12 }} animate={{ x: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 12 }}/>
        <motion.path d="M70 60 H112" className="sv-thread" initial={reduce ? false : { x: -12 }} animate={{ x: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 12 }}/>
        <path d={kind === "used" ? "M60 30 V58 M60 72 V76" : "M50 34 L70 54 M70 34 L50 54"} className="sv-glyph"/>
      </>}
    </svg>
    <div className="sv-copy">
      <strong className="sv-title">{title}</strong>
      {children}
    </div>
  </motion.div>;
}
