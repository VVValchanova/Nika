"use client";

import { useLocale, useRailCopy, useTranslations } from "./locale";

import { CheckCircle2, Clock3, CreditCard, QrCode, Ticket as TicketIcon, TrainFront, X } from "lucide-react";
import "../app/tickets-design.css";
import { motion } from "motion/react";
import Link from "./locale";
import { useSearchParams } from "next/navigation";
import { QRCodeCanvas } from "qrcode.react";
import { useId, useRef, useState, type FormEvent } from "react";
import { api, euros as money, localTime, message } from "../lib/api";
import type { Ticket, Trip } from "../lib/types";
import { Heading, Loading, Notice, SignIn, Status, useResource } from "./shared";
import { useSession } from "./shell";
import { TripTimes } from "./timetable";

type PurchaseForm = { a: string; b: string; date: string; trip_id: string; klass: number; passengers: string[] };
type Quote = { trip: Trip; unit_price: number; total: number };

export function Purchase() {
  const t = useTranslations();
  const { user, pending } = useSession();
  const query = useSearchParams();
  const tripId = query.get("trip") ?? "";
  const a = query.get("a") ?? "";
  const b = query.get("b") ?? "";
  const date = query.get("date") ?? "";
  if (pending) return <Loading/>;
  if (!tripId || !a || !b || !date) return <><Heading title={t("ui.buy-a-ticket")}/><Link href="/timetable">{t("ui.choose-a-journey")}</Link></>;
  if (!user) return <><Heading title={t("ui.buy-a-ticket")}/><SignIn next={"/purchase?" + query.toString()}/></>;
  return <Checkout key={query.toString()} route={{ a, b, date, trip_id: tripId }} name={user.name}/>;
}

function Checkout({ route, name }: { route: Omit<PurchaseForm, "klass" | "passengers">; name: string }) {
  const t = useTranslations();
  const locale = useLocale();
  const display = useRailCopy();
  const { a, b, date } = route;
  const [step, setStep] = useState(0);
  const [count, setCount] = useState(1);
  const [klass, setKlass] = useState(2);
  const [names, setNames] = useState([name]);
  const [review, setReview] = useState<{ quote: Quote; form: PurchaseForm; id: string }>();
  const [tickets, setTickets] = useState<Ticket[]>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const payment = useResource<{ demo: boolean }>("/payment-mode");
  const availability = useResource<Trip[]>("/trips?" + new URLSearchParams({ a, b, date }));
  const trip = review?.quote.trip ?? availability.value?.find(item => item.id === route.trip_id);
  const total = review?.quote.total ?? (trip && (klass === 1 ? trip.price1 : trip.price2) * count);

  async function preview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const form = { ...route, klass, passengers: Array.from({ length: count }, (_, index) => names[index].trim()) };
      if (form.passengers.some(value => !value)) throw new Error(t("ui.enter-a-name-for-each"));
      const quote = await api<Quote>("/tickets/quote", "POST", form);
      setReview({ quote, form, id: crypto.randomUUID() });
      setStep(2);
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy(false);
    }
  }

  async function pay() {
    if (!review || busy) return;
    setError("");
    setBusy(true);
    try {
      const result = await api<{ tickets: Ticket[] }>("/tickets", "POST", { ...review.form, request_id: review.id });
      setTickets(result.tickets);
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <Heading title={t("ui.buy-a-ticket")}/>
    <ol className="steps checkout-steps" aria-label={t("ui.purchase-steps")}>
      {[t("ui.journey"), t("ui.passengers"), t("ui.review"), t("ui.payment")].map((label, index) =>
        <li key={label} aria-current={!tickets && index === step ? "step" : undefined} className={index <= step ? "reached" : ""}>
          <motion.span layout>{tickets || index < step ? <CheckCircle2 size={17} aria-hidden="true"/> : index + 1}</motion.span>{label}
        </li>)}
    </ol>
    {error && <Notice>{error}</Notice>}
    {tickets ? <>
      <motion.div className="success-banner" role="status" initial={{ scale: .98 }} animate={{ scale: 1 }}>
        <CheckCircle2 aria-hidden="true"/><strong>{tickets.length === 1 ? t("ui.ticket-issued") : t("ui.tickets-issued")}</strong>
        <Link href="/tickets">{t("ui.my-tickets-163")}</Link>
      </motion.div>
      {tickets.map(ticket => <TicketCard key={ticket.code} ticket={ticket}/>)}
    </> : <div className="checkout-layout">
      <aside className="panel checkout-summary" aria-label={t("ui.journey-summary")}>
        <div className="planner-heading"><TrainFront size={21} aria-hidden="true"/><h2>{t("ui.your-journey")}</h2></div>
        {trip ? <TripTimes trip={trip}/> : <strong>{display(a)} → {display(b)}</strong>}
        <p>{date} · {count === 1 ? t("ui.1-passenger") : count + t("ui.passengers-252")} · {klass} {t("ui.class")}</p>
        {typeof total === "number" && <div className="checkout-total"><span>{review ? t("ui.total") : t("ui.estimated")}</span><strong>{money(total, locale)}</strong></div>}
      </aside>
      <motion.div className="checkout-content" key={step} initial={{ opacity: .75 }} animate={{ opacity: 1 }} transition={{ duration: .16 }}>
      {step === 0 ? <section className="panel form">
        <h2>{t("ui.confirm-your-service")}</h2>
        {availability.error ? <Notice>{availability.error}</Notice> : !availability.value ? <Loading/> :
          trip ? <p>{t("ui.train-257")} {trip.legs.map(leg => leg.id).join(" / ")} · {trip.minutes} {t("ui.min")}</p> :
            <Notice>{t("ui.this-service-is-no-longer")}</Notice>}
        <div className="actions">
          <Link href={"/timetable?" + new URLSearchParams({ a, b, date })} className="button checkout-back">{t("ui.back-to-timetable")}</Link>
          <button type="button" disabled={!trip} onClick={() => setStep(1)}>{t("ui.continue-to-passengers")}</button>
        </div>
      </section> : step === 1 ? <form className="panel form" onSubmit={preview}>
      <h2>{t("ui.passengers-and-fare")}</h2>
      <label>{t("ui.number-of-passengers")}<select value={count} onChange={event => {
        const value = Number(event.target.value);
        setNames(list => Array.from({length: Math.max(value, list.length)}, (_, index) => list[index] ?? ""));
        setCount(value);
      }}>{Array.from({length: 8}, (_, index) => <option key={index}>{index + 1}</option>)}</select></label>
      {Array.from({length: count}, (_, index) => <label key={index}>{t("ui.passenger-name")} {index + 1}
        <input maxLength={100} required value={names[index]} onChange={event => setNames(list => list.map(
          (value, position) => position === index ? event.target.value : value
        ))}/></label>)}
      <label>{t("ui.fare")}<select value={klass} onChange={event => setKlass(Number(event.target.value))}>
        <option value={2}>{t("ui.second-class-265")}</option><option value={1}>{t("ui.first-class")}</option>
      </select></label>
      <div className="actions">
        <button type="button" className="secondary" disabled={busy} onClick={() => setStep(0)}>{t("ui.back")}</button>
        <button disabled={busy}>{busy ? t("ui.calculating") : t("ui.review-the-fare")}</button>
      </div>
      </form> : step === 2 && review ? <section className="panel form">
        <h2>{t("ui.review-your-order")}</h2>
        <ul className="checkout-passengers">{review.form.passengers.map((passenger, index) => <li key={index}>{passenger}</li>)}</ul>
        <div className="actions">
          <button className="secondary" type="button" onClick={() => { setReview(undefined); setStep(1); }}>{t("ui.edit")}</button>
          <button type="button" onClick={() => setStep(3)}>{t("ui.continue-to-payment")}</button>
        </div>
      </section> : <section className="panel form">
        <h2>{t("ui.payment")}</h2>
        {payment.error ? <Notice>{payment.error}</Notice> :
          payment.value?.demo ? <Notice>{t("ui.demo-payment-no-real-funds")}</Notice> :
            payment.value ? <Notice>{t("ui.payment-is-unavailable")}</Notice> : <Loading/>}
        <div className="actions">
          <button className="secondary" disabled={busy} onClick={() => { setError(""); setStep(2); }}>{t("ui.back")}</button>
          <button disabled={busy || !payment.value?.demo} onClick={pay}><CreditCard size={19} aria-hidden="true"/>{busy ? t("ui.issuing") : t("ui.pay-in-demo-mode")}</button>
        </div>
      </section>}
      </motion.div>
    </div>}
  </>;
}

export function TicketCard({ ticket, refresh }: { ticket: Ticket; refresh?: () => void }) {
  const t = useTranslations();
  const display = useRailCopy();
  const locale = useLocale();
  const [now] = useState(() => Date.now());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const qrDialog = useRef<HTMLDialogElement>(null);
  const qrTitle = useId();
  const status = { valid: t("ui.active"), used: t("ui.used"), refunded: t("ui.returned") };
  const expired = ticket.status === "valid" && Date.parse(ticket.valid_until) < now;

  async function refund() {
    setBusy(true);
    setError("");
    try {
      await api("/tickets/" + encodeURIComponent(ticket.code), "DELETE");
      refresh?.();
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy(false);
    }
  }

  return <article className="panel ticket boarding-pass">
    <div className="ticket-details">
      <div className="result-meta"><Status tone={ticket.status === "valid" && !expired ? "good" : ""}>
        {ticket.status === "valid" && !expired ? <CheckCircle2 size={15} aria-hidden="true"/> : <Clock3 size={15} aria-hidden="true"/>}
        {expired ? t("ui.expired") : status[ticket.status]}</Status>
        <span><TrainFront size={16} aria-hidden="true"/> {t("ui.train-257")} {ticket.legs.map(leg => leg.id).join(" / ")}</span></div>
      <TripTimes trip={ticket}/>
      <p>{localTime(ticket.departure_at, locale)} · {ticket.klass} {t("ui.class-281")} {money(ticket.price, locale)}</p>
      <strong>{ticket.name}</strong>
      {ticket.legs.length > 1 && <p>{t("ui.change-trains-at")} {display(ticket.legs[0].to)}</p>}
      {error && <Notice>{error}</Notice>}
      {refresh && ticket.status === "valid" && !expired && <button type="button" className="secondary refund" disabled={busy} onClick={refund}>{t("ui.return-ticket")}</button>}
    </div>
    <div className="boarding-stub">
      <button type="button" onClick={() => qrDialog.current?.showModal()}><QrCode size={20} aria-hidden="true"/>{t("ui.show-qr")}</button>
    </div>
    <dialog ref={qrDialog} className="qr-dialog" aria-labelledby={qrTitle}>
      <header><h2 id={qrTitle}>{t("ui.ticket-qr-code")}</h2><button type="button" className="secondary map-tool" autoFocus
        aria-label={t("ui.close-qr")} onClick={() => qrDialog.current?.close()}><X size={20} aria-hidden="true"/></button></header>
      <p>{ticket.from} → {ticket.to}</p>
      <div className="ticket-qr">
        <QRCodeCanvas value={ticket.code} size={272} marginSize={4} level="M" title={t("ui.ticket-qr-code")}/>
        <code>{ticket.code}</code>
      </div>
    </dialog>
  </article>;
}

export function TicketList({ profile = false }: { profile?: boolean }) {
  const t = useTranslations();
  const [now] = useState(() => Date.now());
  const [revision, setRevision] = useState(0);
  const list = useResource<Ticket[]>("/tickets", revision);
  if (list.error) return <Notice>{list.error}</Notice>;
  if (!list.value) return <Loading/>;
  if (!list.value.length) return <section className="panel empty">
    <TicketIcon size={30} aria-hidden="true"/><h2>{t("ui.you-have-no-tickets-yet")}</h2><Link className="button" href="/timetable">{t("ui.find-a-train-224")}</Link>
  </section>;
  const upcoming = list.value.filter(ticket => ticket.status === "valid" && Date.parse(ticket.departure_at) >= now);
  const archive = list.value.filter(ticket => !upcoming.includes(ticket));
  const render = (items: Ticket[]) => items.map(ticket =>
    <TicketCard key={ticket.code} ticket={ticket} refresh={() => setRevision(value => value + 1)}/>);
  return profile ? <>
    <h2>{t("ui.upcoming-journeys")}</h2>{upcoming.length ? render(upcoming) : <p>{t("ui.no-upcoming-journeys")}</p>}
    <h2>{t("ui.ticket-history")}</h2>{archive.length ? render(archive) : <p>{t("ui.no-tickets-in-your-history")}</p>}
  </> : render(list.value);
}
