"use client";

import { LanguageControl, useLocale, useTranslations } from "./locale";

import Link from "./locale";
import { usePathname } from "next/navigation";
import {
  Clock3, Ellipsis, House, Radar, Ticket,
  TrainFront, UserRound,
} from "lucide-react";
import { MotionConfig } from "motion/react";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, ApiError } from "../lib/api";
import type { Profile } from "../lib/types";
import { stripLocale } from "../lib/locale";
import { ChatLauncher } from "./passenger-chat";

const Session = createContext<{
  user: Profile | null; pending: boolean; setUser: (value: Profile | null) => void;
}>({ user: null, pending: true, setUser: () => {} });

export const useSession = () => useContext(Session);
export const roleLabels = { passenger: "ui.passenger", conductor: "ui.conductor", admin: "ui.administrator" } as const;

const main = [
  ["/", "ui.home", House], ["/timetable", "ui.timetable-299", Clock3],
  ["/tickets", "ui.tickets-300", Ticket], ["/radar", "ui.radar-301", Radar], ["/more", "ui.more", Ellipsis],
] as const;

export function Shell({ children }: { children: ReactNode }) {
  const t = useTranslations();
  const pathname = stripLocale(usePathname());
  const locale = useLocale();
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

  const link = ([href, label, Icon]: typeof main[number]) => {
    const selected = href === "/" ? pathname === "/" :
      pathname === href || pathname.startsWith(href + "/");
    return <Link key={href} href={href} aria-current={selected ? "page" : undefined}>
      <Icon aria-hidden="true" size={19}/><span>{t(label)}</span>
    </Link>;
  };

  return <Session.Provider value={{ user, pending, setUser: updateUser }}>
    <MotionConfig reducedMotion="user">
      <a className="skip" href="#content">{t("ui.skip-to-content")}</a>
      <header className="masthead">
        <div className="masthead-inner">
          <Link href="/" className="brand" aria-label={t("ui.nika-home")}>
            <span className="brand-icon"><TrainFront aria-hidden="true" size={20}/></span>Nika
          </Link>
          <span className="rail-edition">
            <strong lang={locale}>{t("brand.rail")}</strong>
            <span lang={locale === "bg" ? "en" : "bg"}>{locale === "bg" ? "BDZ" : "БДЖ"}</span>
          </span>
          <nav className="desktop-nav" aria-label={t("ui.main-navigation")}>{main.map(link)}</nav>
          <div className="masthead-actions">
            <LanguageControl/>
            <Link className="account-link" href={user ? "/profile" : "/login"}><UserRound size={19} aria-hidden="true"/>{user ? t("ui.profile") : t("ui.sign-in")}</Link>
          </div>
        </div>
      </header>
      <div className="workspace">
        {offline && <div className="offline" role="status">{t("ui.you-are-offline-ticket-purchases")}</div>}
        <main id="content" className="content" tabIndex={-1}>
          {children}
        </main>
      </div>
      <nav className="bottom-nav" aria-label={t("ui.mobile-navigation")}>{main.map(link)}</nav>
      <ChatLauncher/>
    </MotionConfig>
  </Session.Provider>;
}
