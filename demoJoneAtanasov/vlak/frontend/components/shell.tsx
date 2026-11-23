"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CircleHelp, Clock3, Ellipsis, House, Newspaper, Radar, ScanLine, Shield, Ticket,
  TrainFront, UserRound,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, ApiError } from "../lib/api";
import type { Profile } from "../lib/types";

const Session = createContext<{
  user: Profile | null; pending: boolean; setUser: (value: Profile | null) => void;
}>({ user: null, pending: true, setUser: () => {} });

export const useSession = () => useContext(Session);
export const roleLabels = { passenger: "Пътник", conductor: "Кондуктор", admin: "Администратор" };

const main = [
  ["/", "Начало", House], ["/timetable", "Разписание", Clock3],
  ["/tickets", "Билети", Ticket], ["/radar", "Радар", Radar], ["/more", "Още", Ellipsis],
] as const;

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [user, updateUser] = useState<Profile | null>(null);
  const [pending, setPending] = useState(true);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    let active = true;
    api<Profile>("/auth/me").then(value => { if (active) updateUser(value); })
      .catch(error => {
        if (active && error instanceof ApiError && error.status === 401) updateUser(null);
      }).finally(() => { if (active) setPending(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    const change = () => setOffline(!navigator.onLine);
    change();
    window.addEventListener("online", change);
    window.addEventListener("offline", change);
    return () => {
      window.removeEventListener("online", change);
      window.removeEventListener("offline", change);
    };
  }, []);

  const secondary = [
    ["/news", "Новини", Newspaper], ["/info", "Инфо център", CircleHelp],
    ...(user?.role === "conductor" || user?.role === "admin" ? [["/scanner", "Сканиране", ScanLine] as const] : []),
    ...(user?.role === "admin" ? [["/admin", "Управление", Shield] as const] : []),
  ] as const;
  const link = ([href, label, Icon]: typeof main[number] | typeof secondary[number]) => {
    const selected = href === "/" ? pathname === "/" :
      pathname === href || pathname.startsWith(href + "/");
    return <Link key={href} href={href} aria-current={selected ? "page" : undefined}>
      <Icon aria-hidden="true" size={20}/><span>{label}</span>
    </Link>;
  };

  return <Session.Provider value={{ user, pending, setUser: updateUser }}>
    <MotionConfig reducedMotion="user">
      <a className="skip" href="#content">Към съдържанието</a>
      <aside className="rail">
        <Link href="/" className="brand" aria-label="Влак+ начало">
          <span className="brand-icon"><TrainFront aria-hidden="true" size={23}/></span>Влак<span>+</span>
        </Link>
        <nav aria-label="Основна навигация">{main.slice(0, 4).map(link)}<hr/>{secondary.map(link)}{link(main[4])}</nav>
        <div className="rail-bottom"><TrainFront aria-hidden="true" size={16}/> Железопътни пътувания</div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <Link className="mobile-brand" href="/"><TrainFront aria-hidden="true" size={22}/> Влак+</Link>
          <span className="top-title">Пътнически портал</span>
          <Link className="account-link" href={user ? "/profile" : "/login"}><UserRound size={19} aria-hidden="true"/>{user ? "Профил" : "Вход"}</Link>
        </header>
        {offline && <div className="offline" role="status">Няма интернет връзка. Покупката и проверката изискват връзка.</div>}
        <main id="content" className="content" tabIndex={-1}>
          <motion.div key={pathname} initial={{ opacity: 0.7 }} animate={{ opacity: 1 }} transition={{ duration: .18 }}>
            {children}
          </motion.div>
        </main>
      </div>
      <nav className="bottom-nav" aria-label="Мобилна навигация">{main.map(link)}</nav>
    </MotionConfig>
  </Session.Provider>;
}
