"use client";
/*
 * Dock — the mobile bottom navigation („Мобилна навигация“): a glass pill 12 px above the
 * safe area, labelled icons (no magnification), and a short thread under the current item.
 */
import Link from "next/link";
import { motion } from "motion/react";
import type { NavItem } from "./nav";

export function Dock({ items, current }: { items: readonly NavItem[]; current: (href: string) => boolean }) {
  return <nav className="dock" aria-label="Мобилна навигация">
    {items.map(([href, label, Icon]) => {
      const active = current(href);
      return <Link key={href} href={href} aria-current={active ? "page" : undefined}>
        {active && <motion.span className="dock-thread" layoutId="dock-thread" transition={{ type: "spring", stiffness: 380, damping: 30 }}/>}
        <Icon aria-hidden="true" size={21} strokeWidth={active ? 2.2 : 1.8}/><span>{label}</span>
      </Link>;
    })}
  </nav>;
}
