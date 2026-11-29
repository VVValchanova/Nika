"use client";

import Image from "next/image";
import { ArrowDown, ArrowUpRight, Box, Euro, Info, MessageCircle, Radar, Ticket } from "lucide-react";
import { HomePlanner } from "../components/home-planner";
import Link, { useLocale, useTranslations } from "../components/locale";
import { translate, type CopyKey } from "../lib/copy";

function PanelLabel({ number, label, id }: { number: string; label: CopyKey; id: string }) {
  const locale = useLocale();
  const alternate = locale === "bg" ? "en" : "bg";
  return <div className="profile-label">
    <span className="profile-number" aria-hidden="true">{number}</span>
    <div><h2 id={id}>{translate(locale, label)}</h2><span lang={alternate}>{translate(alternate, label)}</span></div>
  </div>;
}

export default function Home() {
  const t = useTranslations();
  return <div className="nika-home">
    <section className="panel profile-hero" aria-labelledby="profile-headline">
      <PanelLabel number="01" label="profile.intro" id="profile-intro"/>
      <div className="profile-facts">
        <h1 id="profile-headline">{t("profile.heading")}</h1>
        <p>{t("profile.description")}</p>
        <div className="profile-meta">
          <div><span className="profile-icon"><Box size={18} aria-hidden="true"/></span><span><small>{t("profile.map-mode")}</small><strong>2D / 3D</strong></span></div>
          <div><span className="profile-icon"><Euro size={18} aria-hidden="true"/></span><span><small>{t("profile.fares")}</small><strong>EUR</strong></span></div>
        </div>
        <a className="button profile-cta" href="#trip-planner">{t("profile.explore")} <ArrowDown size={17} aria-hidden="true"/></a>
      </div>
      <figure className="profile-render">
        <span className="profile-display" aria-hidden="true">{t("profile.display")}</span>
        <Image src="/train-studio.webp" alt={t("profile.render-alt")} width={1540} height={513} sizes="(max-width: 767px) 96vw, 68vw" preload/>
        <figcaption>{t("profile.render-caption")}</figcaption>
      </figure>
    </section>
    <section className="panel profile-section" aria-labelledby="profile-routes">
      <PanelLabel number="02" label="profile.routes" id="profile-routes"/>
      <HomePlanner/>
    </section>
    <section className="panel profile-section travel-board" aria-labelledby="travel-board-heading">
      <PanelLabel number="03" label="profile.travel-tools" id="travel-board-heading"/>
      <div className="travel-links">
        <Link href="/radar"><Radar aria-hidden="true"/><div><strong>{t("ui.radar-301")}</strong><span>{t("profile.radar-detail")}</span></div><ArrowUpRight aria-hidden="true"/></Link>
        <Link href="/tickets"><Ticket aria-hidden="true"/><div><strong>{t("ui.my-tickets-163")}</strong><span>{t("profile.ticket-detail")}</span></div><ArrowUpRight aria-hidden="true"/></Link>
        <Link href="/assistant"><MessageCircle aria-hidden="true"/><div><strong>{t("ui.nika-assistant")}</strong><span>{t("profile.help-detail")}</span></div><ArrowUpRight aria-hidden="true"/></Link>
      </div>
      <aside className="travel-notice">
        <Info size={20} aria-hidden="true"/>
        <p>{t("profile.notice")}</p>
        <Link href="/news">{t("profile.news")} <ArrowUpRight size={18} aria-hidden="true"/></Link>
      </aside>
    </section>
  </div>;
}
