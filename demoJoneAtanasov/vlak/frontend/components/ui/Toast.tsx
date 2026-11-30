"use client";
/*
 * Toast — short confirmations („Промените са запазени.“). Call `toast("…")` from anywhere;
 * one polite live region announces it; it slides up and leaves after four seconds.
 */
import { AnimatePresence, motion } from "motion/react";
import { CircleCheck } from "lucide-react";
import { useEffect, useState } from "react";

export function toast(message: string) {
  window.dispatchEvent(new CustomEvent("nika:toast", { detail: message }));
}

export function ToastRegion() {
  const [items, setItems] = useState<{ id: number; text: string }[]>([]);
  useEffect(() => {
    let id = 0;
    const add = (event: Event) => {
      const entry = { id: ++id, text: String((event as CustomEvent).detail) };
      setItems(list => [...list.slice(-2), entry]);
      window.setTimeout(() => setItems(list => list.filter(item => item.id !== entry.id)), 4000);
    };
    window.addEventListener("nika:toast", add);
    return () => window.removeEventListener("nika:toast", add);
  }, []);
  return <div className="toast-region" role="status" aria-live="polite">
    <AnimatePresence>{items.map(item => <motion.p key={item.id} className="toast" layout
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
      <CircleCheck size={18} aria-hidden="true"/>{item.text}</motion.p>)}</AnimatePresence>
  </div>;
}
