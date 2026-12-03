"use client";
/*
 * FloatingNav — the top navigation („Основна навигация“): a glass pill 12 px from the top.
 * A short glowing thread segment slides under the hovered or current item; after 40 px of
 * scroll the pill tightens and gains blur. On phones only the logo and account remain.
 */
import Link from "next/link";
import { Ticket, UserRound } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import type { Profile } from "../../lib/types";
import { ThemeControl } from "../theme";
import { Logo } from "./Logo";
import type { NavItem } from "./nav";

export function FloatingNav({ items, current, user }: {
  items: readonly NavItem[]; current: (href: string) => boolean; user: Profile | null;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [hovered, setHovered] = useState<string>();
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 40);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  const lit = hovered ?? items.find(([href]) => current(href))?.[0];

  return <header className="floating-nav" data-scrolled={scrolled || undefined}>
    <div className="fn-pill">
      <Link href="/" className="fn-logo" aria-label="Nika, начало"><Logo/></Link>
      <nav className="fn-links" aria-label="Основна навигация" onPointerLeave={() => setHovered(undefined)}>
        {items.filter(([href]) => href !== "/").map(([href, label]) => <Link key={href} href={href}
          aria-current={current(href) ? "page" : undefined}
          onPointerEnter={() => setHovered(href)} onFocus={() => setHovered(href)} onBlur={() => setHovered(undefined)}>
          {label}
          {lit === href && <motion.span className="fn-thread" layoutId="fn-thread" transition={{ type: "spring", stiffness: 380, damping: 30 }}/>}
        </Link>)}
      </nav>
      <div className="fn-actions">
        <ThemeControl/>
        <Link className="fn-account" href={user ? "/profile" : "/login"} aria-label={user ? "Профил" : "Вход"}>
          <UserRound size={18} aria-hidden="true"/><span>{user ? "Профил" : "Вход"}</span>
        </Link>
        <Link className="button button-primary fn-cta" href="/timetable"><Ticket size={17} aria-hidden="true"/>Купи билет</Link>
      </div>
    </div>
  </header>;
}
