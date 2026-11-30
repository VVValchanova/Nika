"use client";

import Link from "next/link";
import { Command, UserRound } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import type { Profile } from "../../lib/types";
import { ThemeControl } from "../theme";
import type { NavItem } from "./nav";
import { NextTrip } from "./NextTrip";
import { Wordmark } from "./Wordmark";

/** Transparent over the hero; turns to glass after 40 px of scroll. */
export function Masthead({ items, current, user }: {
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

  return <header className="masthead" data-scrolled={scrolled}>
    <div className="masthead-inner">
      <Link href="/" className="brand" aria-label="Nika, начало"><Wordmark/></Link>
      <nav className="spotlight-nav" aria-label="Основна навигация" onPointerLeave={() => setHovered(undefined)}>
        {items.map(([href, label]) => <Link key={href} href={href} aria-current={current(href) ? "page" : undefined}
          onPointerEnter={() => setHovered(href)} onFocus={() => setHovered(href)} onBlur={() => setHovered(undefined)}>
          {lit === href && <motion.span className="spotlight" layoutId="nav-spotlight"
            transition={{ type: "spring", stiffness: 420, damping: 34 }}/>}
          <span>{label}</span>
        </Link>)}
      </nav>
      <div className="masthead-actions">
        <button type="button" className="ghost palette-trigger" aria-label="Бърз преход (Ctrl+K)"
          onClick={() => window.dispatchEvent(new Event("nika:palette"))}>
          <Command size={16} aria-hidden="true"/><kbd>K</kbd>
        </button>
        <ThemeControl/>
        <Link className="account-link" href={user ? "/profile" : "/login"}>
          <UserRound size={18} aria-hidden="true"/><span>{user ? "Профил" : "Вход"}</span>
        </Link>
      </div>
    </div>
    {user && <NextTrip/>}
  </header>;
}
