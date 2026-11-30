"use client";

import Link from "next/link";
import { motion } from "motion/react";
import type { NavItem } from "./nav";

/** Mobile navigation: a floating glass pill 12 px above the safe area. */
export function Dock({ items, current }: { items: readonly NavItem[]; current: (href: string) => boolean }) {
  return <nav className="dock" aria-label="Мобилна навигация">
    {items.map(([href, label, Icon]) => {
      const active = current(href);
      return <Link key={href} href={href} aria-current={active ? "page" : undefined}>
        {active && <motion.span className="dock-active" layoutId="dock-active"
          transition={{ type: "spring", stiffness: 420, damping: 34 }}/>}
        <Icon aria-hidden="true" size={20}/><span>{label}</span>
      </Link>;
    })}
  </nav>;
}
