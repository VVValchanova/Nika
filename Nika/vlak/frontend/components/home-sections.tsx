"use client";
/*
 * Home sections after the Stage. Each section has a different composition:
 * a real departure board, a scroll-told "how it works" with a sticky phone, an asymmetric
 * "what Nika does", the conductor's verdict, the assistant, news, and a calm closing Stage.
 */
import Link from "next/link";
import { ArrowRight, Download, MessageCircle, Search, Ticket, UserPlus } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { euros, localDate } from "../lib/api";
import type { Article, Line, Station, Trip } from "../lib/types";
import { useResource } from "./shared";
import { BoardingPass } from "./ui/BoardingPass";
import { Button, buttonClass } from "./ui/Button";
import { EmptyState } from "./ui/EmptyState";
import { NetworkStatic } from "./ui/NetworkStatic";
import { ScanVerdict, type Verdict } from "./ui/ScanVerdict";
import { SeatMap, type SeatInfo } from "./ui/SeatMap";
import { Segmented } from "./ui/Segmented";
import { Skeleton } from "./ui/Skeleton";
import { SplitFlap } from "./ui/SplitFlap";
import { Stage } from "./ui/Stage";
import { delayChip, StatusChip } from "./ui/StatusChip";
import { Tabs } from "./ui/Tabs";
import { ThreadArt } from "./ui/ThreadArt";

const demoPass = { from: "София", to: "Бургас", leave: "08:10", arrive: "13:42", date: "Пример", trains: "L1f-08:10",
  klass: 2, seat: "Вагон 2, място 18", price: "18,40 €", name: "Мария Петрова" };
const demoSeats: SeatInfo[] = Array.from({ length: 12 }, (_, index) => ({
  id: `2-${index + 13}`, coach: 2, number: index + 13,
  state: index === 5 ? "selected" : [1, 2, 8, 10].includes(index) ? "taken" : "free",
}));

function SectionHead({ eyebrow, children, lede }: { eyebrow: string; children: ReactNode; lede?: string }) {
  return <header className="section-head"><span className="eyebrow">{eyebrow}</span><h2>{children}</h2>{lede && <p>{lede}</p>}</header>;
}

/* ——— Departure board ——— */
export function DepartureBoard() {
  const [to, setTo] = useState<"Пловдив" | "Бургас" | "Варна">("Бургас");
  const date = localDate();
  const trips = useResource<Trip[]>("/trips?" + new URLSearchParams({ a: "София", b: to, date }));
  const href = () => "/timetable?" + new URLSearchParams({ a: "София", b: to, date });
  return <section className="home-section board-section" aria-labelledby="board-title">
    <SectionHead eyebrow="Табло">
      <span id="board-title">Заминаващи <span className="thread-text">днес.</span></span>
    </SectionHead>
    <Tabs label="Направление" value={to} onChange={setTo} tabs={[
      { value: "Пловдив", label: "София → Пловдив" }, { value: "Бургас", label: "София → Бургас" }, { value: "Варна", label: "София → Варна" }]}/>
    <div className="board" role="region" aria-label={`Табло София → ${to}`}>
      <div className="board-head" aria-hidden="true"><span>Час</span><span>Влак</span><span>Пристига</span><span>Статус</span><span>Цена</span></div>
      {trips.error ? <EmptyState kind="error" title="Таблото не се зареди.">{trips.error}</EmptyState> :
        !trips.value ? <Skeleton count={4}/> :
        !trips.value.length ? <EmptyState title="Днес няма повече влакове по тази линия." action={<Link className={buttonClass("secondary")} href={href()}>Виж утре</Link>}/> :
        <ol className="board-rows">{trips.value.slice(0, 5).map(trip => <li key={trip.id}>
          <Link href={href()}>
            <SplitFlap className="board-time" value={trip.leave}/>
            <code className="board-train">{trip.legs.map(leg => leg.id).join(" / ")}</code>
            <span className="board-arrive">{trip.arrive} · {trip.to}</span>
            <span className="board-status">{delayChip(Math.max(0, ...trip.legs.map(leg => leg.delay)))}</span>
            <span className="board-price">{euros(trip.price2)}</span>
          </Link>
        </li>)}</ol>}
    </div>
    <p className="board-note"><StatusChip tone="info" size="sm">Демо</StatusChip> Демонстрационни разписания. Часовете са по местно време.</p>
  </section>;
}

/* ——— How it works: sticky phone + steps that scroll past (no scroll-jacking) ——— */
const steps = [
  { title: "Намерете влака", text: "Изберете гари и дата. Таблото показва час, прекачвания, цена и закъснения.", icon: Search },
  { title: "Изберете място", text: "Вагонът отгоре: свободните места светят, заетите са зачеркнати.", icon: Ticket },
  { title: "Платете тестово", text: "Демо плащане без реални средства. Бордната карта се отпечатва веднага.", icon: ArrowRight },
  { title: "Покажете QR кода", text: "Кондукторът сканира и за две секунди вижда „Валиден билет“.", icon: Ticket },
];

function PhoneScreen({ step }: { step: number }) {
  return <div className="phone-screen" data-step={step}>
    {step === 0 && <div className="ps-search"><p className="ps-route"><b>София</b><i/><b>Бургас</b></p>
      {["08:10", "12:30", "16:45"].map((time, index) => <p key={time} className="ps-row"><b>{time}</b><span/><em>{["13:42", "18:51", "22:10"][index]}</em></p>)}</div>}
    {step === 1 && <div className="ps-seats"><SeatMap label="Пример за избор на място" seats={demoSeats} onSelect={() => {}}/></div>}
    {step === 2 && <div className="ps-pay"><p>Общо</p><b>18,40 €</b><span className="status-chip tone-info chip-sm">Тестово плащане.</span><i/></div>}
    {step === 3 && <div className="ps-qr"><div><QRCodeSVG value="nika-demo-pass" size={120} marginSize={2}/></div><p>L1f-08:10 · вагон 2, място 18</p></div>}
  </div>;
}

export function HowItWorks() {
  const [active, setActive] = useState(0);
  const blocks = useRef<(HTMLLIElement | null)[]>([]);
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.index));
    }, { rootMargin: "-45% 0px -45% 0px" });
    blocks.current.forEach(block => block && observer.observe(block));
    return () => observer.disconnect();
  }, []);
  return <section className="home-section story" aria-labelledby="story-title">
    <SectionHead eyebrow="Как работи"><span id="story-title">От гарата до влака <span className="thread-text">за минута.</span></span></SectionHead>
    <div className="story-grid">
      <div className="story-phone" inert><div className="phone"><span className="phone-notch"/><PhoneScreen step={active}/></div></div>
      <ol className="story-steps">
        <span className="story-thread" aria-hidden="true" style={{ "--progress": (active + 1) / steps.length } as React.CSSProperties}/>
        {steps.map((step, index) => <li key={step.title} data-index={index} data-active={index === active || undefined}
          ref={node => { blocks.current[index] = node; }}>
          <span className="story-number">{String(index + 1).padStart(2, "0")}</span>
          <h3>{step.title}</h3><p>{step.text}</p>
          <div className="story-inline" inert><PhoneScreen step={index}/></div>
        </li>)}
      </ol>
    </div>
  </section>;
}

/* ——— What Nika does: asymmetric composition, each cell a different kind of content ——— */
export function WhatNikaDoes({ stations, lines }: { stations: Station[]; lines: Line[] }) {
  return <section className="home-section features" aria-labelledby="features-title">
    <SectionHead eyebrow="Какво прави Nika"><span id="features-title">Всичко за пътуването, <span className="thread-text">на едно място.</span></span></SectionHead>
    <div className="features-grid">
      <article className="feature f-pass">
        <BoardingPass pass={demoPass} status={<StatusChip tone="ok" size="sm">Активен</StatusChip>}
          stub={<div className="f-qr"><QRCodeSVG value="nika-demo-pass" size={112} marginSize={2}/></div>}/>
        <div className="feature-copy"><h3>Бордна карта в джоба</h3><p>Чете се на слънце и в тъмен вагон. QR кодът е винаги неподвижен.</p></div>
      </article>
      <article className="feature f-seats">
        <div inert><SeatMap label="Пример за вагон" seats={demoSeats} onSelect={() => {}}/></div>
        <div className="feature-copy"><h3>Място по избор</h3><p>Свободно, заето, избрано: всяко с икона, не само с цвят.</p></div>
      </article>
      <Link className="feature f-radar" href="/radar">
        <div className="f-radar-map"><NetworkStatic stations={stations} lines={lines} route={["София", "Варна"]} focus="center"/>
          <span className="f-train" style={{ left: "42%", top: "38%" }}/><span className="f-train" style={{ left: "64%", top: "60%" }}/></div>
        <div className="feature-copy"><h3>Радар на влаковете</h3><p>Къде е влакът, коя е следващата гара и има ли закъснение.</p></div>
      </Link>
      <button type="button" className="feature f-chat" aria-label="Отвори чата с помощника" onClick={() => window.dispatchEvent(new Event("nika:assistant"))}>
        <span className="f-bubble f-q">Как да покажа QR кода си?</span>
        <span className="f-bubble f-a">Отворете „Моите билети“ и натиснете „Покажи QR“.</span>
        <span className="feature-copy"><span className="f-title">Помощник Nika</span><span>Отговаря на български, денем и нощем.</span></span>
      </button>
      <Link className="feature f-install" href="/install">
        <Download size={28} aria-hidden="true"/>
        <span className="feature-copy"><span className="f-title">Инсталирайте приложението</span><span>Отваря се от началния екран като истинско приложение.</span></span>
      </Link>
    </div>
  </section>;
}

/* ——— For conductors: the verdict moment ——— */
export function ForConductors() {
  const [kind, setKind] = useState<Verdict>("valid");
  return <section className="home-section conductors" aria-labelledby="conductor-title">
    <div className="conductor-copy">
      <SectionHead eyebrow="За кондуктори" lede="Един екран, една ръка, един момент. Резултатът се чете от една ръка разстояние в тъмен вагон и на слънце.">
        <span id="conductor-title">Проверка <span className="thread-text">за две секунди.</span></span>
      </SectionHead>
      <Segmented label="Пример за резултат" value={kind} onChange={setKind} options={[
        { value: "valid", label: "Валиден" }, { value: "used", label: "Използван" }, { value: "invalid", label: "Невалиден" }]}/>
    </div>
    <div className="conductor-demo">
      <ScanVerdict key={kind} kind={kind} haptic={false} title={kind === "valid" ? "Валиден" : kind === "used" ? "Използван" : "Невалиден"}>
        <p>{kind === "valid" ? "Вагон 2, място 18 · София → Бургас" : kind === "used" ? "Проверен в 08:42" : "Кодът не е намерен"}</p>
        <small>Пример</small>
      </ScanVerdict>
    </div>
  </section>;
}

/* ——— Assistant ——— */
export function AssistantCallout() {
  return <section className="home-section assistant-callout" aria-labelledby="assistant-title">
    <p className="eyebrow">Помощник</p>
    <h2 id="assistant-title">Попитайте Nika. <span className="thread-text">На български.</span></h2>
    <p>Кога има влак, къде е билетът ви, как да следите закъснение.</p>
    <Button size="lg" icon={<MessageCircle size={18}/>} onClick={() => window.dispatchEvent(new Event("nika:assistant"))}>Отвори помощника</Button>
  </section>;
}

/* ——— News: three latest, editorial cards with our own illustrations ——— */
export function NewsStrip() {
  const news = useResource<Article[]>("/news");
  const items = news.value?.slice(0, 3);
  return <section className="home-section news-strip" aria-labelledby="news-title">
    <div className="news-head">
      <SectionHead eyebrow="Новини"><span id="news-title">От линията.</span></SectionHead>
      <Link className={buttonClass("secondary")} href="/news">Всички новини</Link>
    </div>
    {news.error ? <EmptyState kind="error" title="Новините не се заредиха.">{news.error}</EmptyState> : !items ? <Skeleton count={3} shape="lines"/> :
      <div className="news-cards">{items.map((article, index) => <Link key={article.slug} href={"/news/" + article.slug}
        className={`news-card ${index === 0 ? "news-lead" : ""}`}>
        <span className="news-art"><ThreadArt seed={article.slug}/></span>
        <span className="news-meta"><StatusChip size="sm">{article.category}</StatusChip><time dateTime={article.published}>{article.published}</time></span>
        <span className="news-title">{article.title}</span>
        <span className="news-summary">{article.summary}</span>
      </Link>)}</div>}
  </section>;
}

/* ——— Final call to action on a calm Stage ——— */
export function FinalStage({ stations, lines }: { stations: Station[]; lines: Line[] }) {
  return <Stage className="final-stage" label="final-title" calm>
    <NetworkStatic stations={stations} lines={lines} focus="center"/>
    <div className="final-copy">
      <h2 id="final-title">Следващият влак е <span className="thread-text">в джоба ви.</span></h2>
      <p>Инсталирайте Nika на телефона си и пазете билетите на едно място.</p>
      <div className="final-actions">
        <Link className={buttonClass("primary", "lg")} href="/install"><Download size={18} aria-hidden="true"/>Инсталирайте Nika</Link>
        <Link className={buttonClass("secondary", "lg")} href="/register"><UserPlus size={18} aria-hidden="true"/>Регистрация</Link>
        <Link className={buttonClass("ghost", "lg")} href="/login">Вход</Link>
      </div>
    </div>
  </Stage>;
}
