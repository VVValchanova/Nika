"use client";
/*
 * SwapButton — От ⇄ До. The arrows turn half a revolution on a spring each time the
 * stations trade places, while the two fields slide past each other (planner CSS).
 * Keeps the accessible name „Размени гарите“.
 */
import { ArrowUpDown } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";

export function SwapButton({ onSwap }: { onSwap: () => void }) {
  const reduce = useReducedMotion();
  const [turns, setTurns] = useState(0);
  return <button type="button" className="swap-button" aria-label="Размени гарите"
    onClick={() => { onSwap(); setTurns(value => value + 1); }}>
    <motion.span animate={{ rotate: reduce ? 0 : turns * 180 }} transition={{ type: "spring", stiffness: 380, damping: 30 }}>
      <ArrowUpDown size={18} aria-hidden="true"/>
    </motion.span>
  </button>;
}
