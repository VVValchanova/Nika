"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { WifiOff } from "lucide-react";
import { MotionConfig } from "motion/react";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, ApiError } from "../lib/api";
import type { Profile } from "../lib/types";
import { ChatLauncher } from "./passenger-chat";
import { Dock } from "./ui/Dock";
import { FloatingNav } from "./ui/FloatingNav";
import { isCurrent, mainNav } from "./ui/nav";
import { ToastRegion } from "./ui/Toast";
import { TripIsland } from "./ui/TripIsland";

const Session = createContext<{
  user: Profile | null; pending: boolean; setUser: (value: Profile | null) => void;
}>({ user: null, pending: true, setUser: () => {} });

export const useSession = () => useContext(Session);
export const roleLabels = { passenger: "Пътник", conductor: "Кондуктор", admin: "Администратор" };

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

  const current = isCurrent(pathname);

  return <Session.Provider value={{ user, pending, setUser: updateUser }}>
    <MotionConfig reducedMotion="user">
      <a className="skip" href="#content">Към съдържанието</a>
      <FloatingNav items={mainNav} current={current} user={user}/>
      {user && <TripIsland/>}
      {offline && <div className="offline-banner" role="status"><WifiOff size={16} aria-hidden="true"/>
        Няма интернет връзка. Покупката и проверката изискват връзка.</div>}
      <main id="content" className="content" data-route={pathname === "/" ? "home" : pathname.split("/")[1]} tabIndex={-1}>
        {/* Page change: a short CSS fade-and-lift that never hides server-rendered content. */}
        <div key={pathname} className="page page-enter">{children}</div>
      </main>
      <footer className="site-footer">
        <nav aria-label="Долна навигация">
          <Link href="/info">Инфо център</Link><Link href="/guide">Ръководство</Link><Link href="/news">Новини</Link>
          <Link href="/reports">Сигнали</Link><Link href="/install">Инсталиране</Link>
        </nav>
        <p>Nika · демонстрационен проект · GPL-2.0</p>
        <span className="footer-word" aria-hidden="true">Nika</span>
      </footer>
      <Dock items={mainNav} current={current}/>
      <ChatLauncher/>
      <ToastRegion/>
    </MotionConfig>
  </Session.Provider>;
}
