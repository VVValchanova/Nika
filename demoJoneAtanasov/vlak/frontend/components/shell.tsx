"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { WifiOff } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, ApiError } from "../lib/api";
import type { Profile } from "../lib/types";
import { ChatLauncher } from "./passenger-chat";
import { CommandPalette } from "./ui/CommandPalette";
import { Dock } from "./ui/Dock";
import { Masthead } from "./ui/Masthead";
import { isCurrent, mainNav } from "./ui/nav";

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
      <Masthead items={mainNav} current={current} user={user}/>
      {offline && <div className="offline-banner" role="status"><WifiOff size={16} aria-hidden="true"/>
        Няма интернет връзка. Покупката и проверката изискват връзка.</div>}
      <main id="content" className="content" data-route={pathname === "/" ? "home" : pathname.split("/")[1]} tabIndex={-1}>
        <motion.div key={pathname} className="page" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: .32, ease: [.16, 1, .3, 1] }}>
          {children}
        </motion.div>
      </main>
      <footer className="site-footer">
        <span>© Nika · демонстрационен проект</span>
        <nav aria-label="Долна навигация">
          <Link href="/info">Инфо център</Link><Link href="/guide">Ръководство</Link>
          <Link href="/news">Новини</Link><Link href="/reports">Сигнали</Link><Link href="/install">Инсталиране</Link>
        </nav>
      </footer>
      <Dock items={mainNav} current={current}/>
      <ChatLauncher/>
      <CommandPalette user={user}/>
    </MotionConfig>
  </Session.Provider>;
}
