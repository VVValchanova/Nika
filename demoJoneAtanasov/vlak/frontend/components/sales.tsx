"use client";

import { CheckCircle2, CreditCard, Ticket as TicketIcon } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { QRCodeCanvas } from "qrcode.react";
import { useState, type FormEvent } from "react";
import { api, euros as money, localTime, message } from "../lib/api";
import type { Ticket, Trip } from "../lib/types";
import { Heading, Loading, Notice, SignIn, Status, useResource } from "./shared";
import { useSession } from "./shell";
import { TripTimes } from "./timetable";

type PurchaseForm = { a: string; b: string; date: string; trip_id: string; klass: number; passengers: string[] };
type Quote = { trip: Trip; unit_price: number; total: number };

export function Purchase() {
  const { user, pending } = useSession();
  const query = useSearchParams();
  const tripId = query.get("trip") ?? "";
  const a = query.get("a") ?? "";
  const b = query.get("b") ?? "";
  const date = query.get("date") ?? "";
  if (pending) return <Loading/>;
  if (!tripId || !a || !b || !date) return <><Heading title="Покупка на билет"/><Link href="/timetable">Изберете пътуване</Link></>;
  if (!user) return <><Heading title="Покупка на билет"/><SignIn next={"/purchase?" + query.toString()}/></>;
  return <Checkout key={query.toString()} route={{ a, b, date, trip_id: tripId }} name={user.name}/>;
}

function Checkout({ route, name }: { route: Omit<PurchaseForm, "klass" | "passengers">; name: string }) {
  const { a, b, date } = route;
  const [count, setCount] = useState(1);
  const [klass, setKlass] = useState(2);
  const [names, setNames] = useState([name]);
  const [review, setReview] = useState<{ quote: Quote; form: PurchaseForm; id: string }>();
  const [tickets, setTickets] = useState<Ticket[]>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const payment = useResource<{ demo: boolean }>("/payment-mode");

  async function preview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const form = { ...route, klass, passengers: Array.from({ length: count }, (_, index) => names[index].trim()) };
      if (form.passengers.some(value => !value)) throw new Error("Въведете име за всеки пътник.");
      const quote = await api<Quote>("/tickets/quote", "POST", form);
      setReview({ quote, form, id: crypto.randomUUID() });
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

  const step = tickets ? 2 : review ? 1 : 0;
  return <>
    <Heading title="Покупка на билет"/>
    <ol className="steps" aria-label="Стъпки при покупка">
      {["Пътници", "Преглед и плащане", "Билет"].map((label, index) =>
        <li key={label} aria-current={index === step ? "step" : undefined} className={index <= step ? "reached" : ""}>
          <motion.span layout>{index < step ? <CheckCircle2 size={17} aria-hidden="true"/> : index + 1}</motion.span>{label}
        </li>)}
    </ol>
    {error && <Notice>{error}</Notice>}
    {tickets ? <>
      <motion.div className="success-banner" role="status" initial={{ scale: .98 }} animate={{ scale: 1 }}>
        <CheckCircle2 aria-hidden="true"/><strong>{tickets.length === 1 ? "Билетът е издаден" : "Билетите са издадени"}</strong>
        <Link href="/tickets">Моите билети</Link>
      </motion.div>
      {tickets.map(ticket => <TicketCard key={ticket.code} ticket={ticket}/>)}
    </> : review ? <section className="panel form">
      <TripTimes trip={review.quote.trip}/>
      <p>{date} · {count} пътник/ци · {klass} клас</p>
      <p className="total"><strong>Общо {money(review.quote.total)}</strong></p>
      {payment.error ? <Notice>{payment.error}</Notice> :
        payment.value?.demo ? <Notice>Тестово плащане. Няма да бъдат таксувани реални средства.</Notice> :
        payment.value ? <Notice>Плащането е недостъпно.</Notice> : <Loading/>}
      <div className="actions">
        <button className="secondary" disabled={busy} onClick={() => { setReview(undefined); setError(""); }}>Редактирай</button>
        <button disabled={busy || !payment.value?.demo} onClick={pay}><CreditCard size={19} aria-hidden="true"/>{busy ? "Издаване…" : "Плати тестово"}</button>
      </div>
    </section> : <form className="panel form narrow" onSubmit={preview}>
      <h2>{a} → {b}</h2><p>{date}</p>
      <label>Брой пътници<select value={count} onChange={event => {
        const value = Number(event.target.value);
        setNames(list => Array.from({length: Math.max(value, list.length)}, (_, index) => list[index] ?? ""));
        setCount(value);
      }}>{Array.from({length: 8}, (_, index) => <option key={index}>{index + 1}</option>)}</select></label>
      {Array.from({length: count}, (_, index) => <label key={index}>Име на пътник {index + 1}
        <input maxLength={100} required value={names[index]} onChange={event => setNames(list => list.map(
          (value, position) => position === index ? event.target.value : value
        ))}/></label>)}
      <label>Тарифа<select value={klass} onChange={event => setKlass(Number(event.target.value))}>
        <option value={2}>2 клас</option><option value={1}>1 клас</option>
      </select></label>
      <button disabled={busy}>{busy ? "Изчисляване…" : "Преглед на цената"}</button>
    </form>}
  </>;
}

export function TicketCard({ ticket, refresh }: { ticket: Ticket; refresh?: () => void }) {
  const [now] = useState(() => Date.now());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const status = { valid: "Активен", used: "Използван", refunded: "Върнат" };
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

  return <article className="panel ticket">
    <div className="ticket-details">
      <div className="result-meta"><Status tone={ticket.status === "valid" && !expired ? "good" : ""}>{expired ? "Изтекъл" : status[ticket.status]}</Status>
        <span>Влак {ticket.legs.map(leg => leg.id).join(" / ")}</span></div>
      <TripTimes trip={ticket}/>
      <p>{localTime(ticket.departure_at)} · {ticket.klass} клас · {money(ticket.price)}</p>
      <strong>{ticket.name}</strong>
      {ticket.legs.length > 1 && <p>Прекачване на гара {ticket.legs[0].to}</p>}
      {error && <Notice>{error}</Notice>}
      {refresh && ticket.status === "valid" && !expired && <button type="button" className="secondary refund" disabled={busy} onClick={refund}>Върни билета</button>}
    </div>
    <div className="ticket-qr">
      <QRCodeCanvas value={ticket.code} size={184} marginSize={4} level="M" title="QR код на билета"/>
      <code>{ticket.code}</code>
    </div>
  </article>;
}

export function TicketList({ profile = false }: { profile?: boolean }) {
  const [now] = useState(() => Date.now());
  const [revision, setRevision] = useState(0);
  const list = useResource<Ticket[]>("/tickets", revision);
  if (list.error) return <Notice>{list.error}</Notice>;
  if (!list.value) return <Loading/>;
  if (!list.value.length) return <section className="panel empty">
    <TicketIcon size={30} aria-hidden="true"/><h2>Все още нямате билети</h2><Link className="button" href="/timetable">Намери влак</Link>
  </section>;
  const upcoming = list.value.filter(ticket => ticket.status === "valid" && Date.parse(ticket.departure_at) >= now);
  const archive = list.value.filter(ticket => !upcoming.includes(ticket));
  const render = (items: Ticket[]) => items.map(ticket =>
    <TicketCard key={ticket.code} ticket={ticket} refresh={() => setRevision(value => value + 1)}/>);
  return profile ? <>
    <h2>Предстоящи пътувания</h2>{upcoming.length ? render(upcoming) : <p>Няма предстоящи пътувания.</p>}
    <h2>История на билетите</h2>{archive.length ? render(archive) : <p>Няма билети в историята.</p>}
  </> : render(list.value);
}
