"use client";

import { CheckCircle2, Clock3, CreditCard, QrCode, Ticket as TicketIcon, TrainFront, X } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { QRCodeCanvas } from "qrcode.react";
import { useId, useRef, useState, type FormEvent } from "react";
import { api, ApiError, euros as money, localTime, message } from "../lib/api";
import type { Ticket, Trip } from "../lib/types";
import { ReturnJourneyPicker, useReturnTrips } from "./return-journey";
import { SeatPicker, useSeatHolds, type Travel } from "./seat-picker";
import { Heading, Loading, Notice, SignIn, Status, useResource } from "./shared";
import { useSession } from "./shell";
import { TripTimes } from "./timetable";

type SeatChoice = { checkout_id: string; seats?: (string | null)[][] };
type PurchaseForm = Travel & SeatChoice & { klass: number; passengers: string[]; return_journey?: Pick<Travel, "date" | "trip_id"> & SeatChoice };
type Quote = { trip: Trip; return_trip?: Trip; unit_price: number; total: number };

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
  return <Checkout key={query.toString()} route={{ a, b, date, trip_id: tripId }} name={user.name}
    initialRoundTrip={query.get("round") === "1"}/>;
}

function Checkout({ route, name, initialRoundTrip }: { route: Travel; name: string; initialRoundTrip: boolean }) {
  const { a, b, date } = route;
  const [step, setStep] = useState(0);
  const [count, setCount] = useState(1);
  const [klass, setKlass] = useState(2);
  const [names, setNames] = useState([name]);
  const [checkoutId] = useState(purchaseId);
  const [returnId] = useState(purchaseId);
  const [roundTrip, setRoundTrip] = useState(initialRoundTrip);
  const [returnDay, setReturnDay] = useState<string>();
  const [returnTrain, setReturnTrain] = useState("");
  const [review, setReview] = useState<{ quote: Quote; form: PurchaseForm; id: string }>();
  const [tickets, setTickets] = useState<Ticket[]>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const holds = useSeatHolds(route, klass, checkoutId, step === 1);
  const payment = useResource<{ demo: boolean; stripe: boolean }>("/payment-mode");
  const availability = useResource<Trip[]>("/trips?" + new URLSearchParams({ a, b, date }));
  const trip = review?.quote.trip ?? availability.value?.find(item => item.id === route.trip_id);
  const returnDate = returnDay ?? trip?.arrival_at.slice(0, 10) ?? "";
  const returnOptions = useReturnTrips(roundTrip ? trip : undefined, returnDate);
  const returning = review?.quote.return_trip ?? returnOptions.trips?.find(item => item.id === returnTrain);
  const returnRoute = { a: b, b: a, date: returnDate, trip_id: returnTrain };
  const returnHolds = useSeatHolds(returnRoute, klass, returnId, step === 1 && roundTrip && !!returning);
  const disabled = busy || holds.pending || returnHolds.pending;
  const fare = (journey: Trip) => klass === 1 ? journey.price1 : journey.price2;
  const total = review?.quote.total ?? (trip && (!roundTrip || returning)
    ? (fare(trip) + (returning ? fare(returning) : 0)) * count : undefined);

  function seatChoice(journey: Trip, picker: typeof holds, id: string): SeatChoice {
    const seats = Array.from({ length: count }, (_, passenger) => journey.legs.map((_, leg) =>
      picker.inventory?.[leg]?.seats.find(seat => seat.passenger === passenger)?.id ?? null));
    return { checkout_id: id, seats: seats.some(row => row.some(Boolean)) ? seats : undefined };
  }

  async function releaseSeats(keep = 0) {
    const releases = await Promise.all([holds.release(keep), ...(roundTrip ? [returnHolds.release(keep)] : [])]);
    return releases.every(Boolean);
  }

  async function preview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || !trip || (roundTrip && !returning)) return;
    setError("");
    setBusy(true);
    try {
      const form: PurchaseForm = { ...route, klass, ...seatChoice(trip, holds, checkoutId),
        passengers: Array.from({ length: count }, (_, index) => names[index].trim()) };
      if (form.passengers.some(value => !value)) throw new Error("Въведете име за всеки пътник.");
      if (roundTrip && returning) form.return_journey = {
        date: returnDate, trip_id: returnTrain, ...seatChoice(returning, returnHolds, returnId),
      };
      const quote = await api<Quote>("/tickets/quote", "POST", form);
      setReview({ quote, form, id: purchaseId() });
      setStep(2);
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    if (await releaseSeats()) {
      setReview(undefined);
      setError("");
      setStep(0);
    }
  }

  async function pay() {
    if (!review || busy) return;
    setError("");
    setBusy(true);
    try {
      if (payment.value?.stripe) {
        const order = await api<{ order_id: string; checkout_url: string; status: string }>(
          "/payments/stripe", "POST", { ...review.form, request_id: review.id },
        );
        window.location.assign(order.status === "pending" ? order.checkout_url :
          "/payment-status?" + new URLSearchParams({ order: order.order_id }));
        return;
      }
      const result = await api<{ tickets: Ticket[] }>("/tickets", "POST", { ...review.form, request_id: review.id });
      setTickets(result.tickets);
    } catch (error) {
      setError(message(error));
      if (error instanceof ApiError && error.status === 409) {
        setReview(undefined);
        setStep(1);
      }
    } finally {
      setBusy(false);
    }
  }

  return <>
    <Heading title="Покупка на билет"/>
    <ol className="steps checkout-steps" aria-label="Стъпки при покупка">
      {["Пътуване", "Пътници", "Преглед", "Плащане"].map((label, index) =>
        <li key={label} aria-current={!tickets && index === step ? "step" : undefined} className={index <= step ? "reached" : ""}>
          <motion.span layout>{tickets || index < step ? <CheckCircle2 size={17} aria-hidden="true"/> : index + 1}</motion.span>{label}
        </li>)}
    </ol>
    {error && <Notice>{error}</Notice>}
    {step > 1 && holds.selectionError && <Notice>{holds.selectionError}</Notice>}
    {step > 1 && returnHolds.selectionError && <Notice>{returnHolds.selectionError}</Notice>}
    {tickets ? <>
      <motion.div className="success-banner" role="status" initial={{ scale: .98 }} animate={{ scale: 1 }}>
        <CheckCircle2 aria-hidden="true"/><strong>{tickets.length === 1 ? "Билетът е издаден" : "Билетите са издадени"}</strong>
        <Link href="/tickets">Моите билети</Link>
      </motion.div>
      {tickets.map(ticket => <TicketCard key={ticket.code} ticket={ticket}/>)}
    </> : <div className="checkout-layout">
      <aside className="panel checkout-summary" aria-label="Обобщение на пътуването">
        <div className="planner-heading"><TrainFront size={21} aria-hidden="true"/><h2>Твоето пътуване</h2></div>
        {roundTrip && <strong>Отиване</strong>}
        {trip ? <TripTimes trip={trip}/> : <strong>{a} → {b}</strong>}
        <p>{date} · {count === 1 ? "1 пътник" : count + " пътници"} · {klass} клас</p>
        {returning && <div className="checkout-return-summary">
          <strong>Връщане</strong><TripTimes trip={returning}/><p>{returnDate}</p>
        </div>}
        {typeof total === "number" && <div className="checkout-total"><span>{review ? "Общо" : "Ориентировъчно"}</span><strong>{money(total)}</strong></div>}
      </aside>
      <motion.div className="checkout-content" key={step} initial={{ opacity: .75 }} animate={{ opacity: 1 }} transition={{ duration: .16 }}>
      {step === 0 ? <section className="panel form">
        <h2>Потвърди избрания курс</h2>
        {availability.error ? <Notice>{availability.error}</Notice> : !availability.value ? <Loading/> :
          trip ? <p>Влак {trip.legs.map(leg => leg.id).join(" / ")} · {trip.minutes} мин</p> :
            <Notice>Курсът вече не е наличен. Избери друго пътуване.</Notice>}
        <label className="checkbox"><input type="checkbox" checked={roundTrip}
          onChange={event => setRoundTrip(event.target.checked)}/>Двупосочен билет</label>
        {roundTrip && trip && <ReturnJourneyPicker outbound={trip} date={returnDate} tripId={returnTrain}
          options={returnOptions} onDate={value => { setReturnDay(value); setReturnTrain(""); }} onTrip={setReturnTrain}/>}
        <div className="actions">
          <Link href={"/timetable?" + new URLSearchParams({ a, b, date })} className="button checkout-back">Към разписанието</Link>
          <button type="button" disabled={!trip || (roundTrip && !returning)} onClick={() => setStep(1)}>Към пътници</button>
        </div>
      </section> : step === 1 ? <form className="panel form" onSubmit={preview}>
      <h2>Пътници и тарифа</h2>
      <label>Брой пътници<select value={count} disabled={disabled} onChange={async event => {
        const value = Number(event.target.value);
        if (value < count && !await releaseSeats(value)) return;
        setNames(list => Array.from({length: Math.max(value, list.length)}, (_, index) => list[index] ?? ""));
        setCount(value);
        if (value < count) {
          void holds.refresh();
          if (roundTrip) void returnHolds.refresh();
        }
      }}>{Array.from({length: 8}, (_, index) => <option key={index}>{index + 1}</option>)}</select></label>
      {Array.from({length: count}, (_, index) => <label key={index}>Име на пътник {index + 1}
        <input maxLength={100} required value={names[index]} onChange={event => setNames(list => list.map(
          (value, position) => position === index ? event.target.value : value
        ))}/></label>)}
      <label>Тарифа<select value={klass} disabled={disabled} onChange={async event => {
        const value = Number(event.target.value);
        if (await releaseSeats()) setKlass(value);
      }}>
        <option value={2}>2 клас</option><option value={1}>1 клас</option>
      </select></label>
      {trip && <SeatPicker trip={trip} count={count} holds={holds} disabled={busy || returnHolds.pending}
        title={roundTrip ? "Места на отиване" : undefined} onSelection={() => setError("")}/>}
      {returning && <SeatPicker trip={returning} count={count} holds={returnHolds} disabled={busy || holds.pending}
        title="Места на връщане" onSelection={() => setError("")}/>}
      <div className="actions">
        <button type="button" className="secondary" disabled={disabled} onClick={cancel}>Назад</button>
        <button disabled={disabled}>{busy ? "Изчисляване…" : "Преглед на цената"}</button>
      </div>
      </form> : step === 2 && review ? <section className="panel form">
        <h2>Преглед на поръчката</h2>
        <ul className="checkout-passengers">{review.form.passengers.map((passenger, index) => <li key={index}>{passenger}
          {review.form.seats?.[index]?.some(Boolean) && <div><small>{roundTrip ? "Отиване" : "Места"} · {review.form.seats[index].map(seatLabel).join(" / ")}</small></div>}
          {review.form.return_journey?.seats?.[index]?.some(Boolean) && <div><small>Връщане · {review.form.return_journey.seats[index].map(seatLabel).join(" / ")}</small></div>}
        </li>)}</ul>
        <div className="actions">
          <button className="secondary" disabled={disabled} type="button" onClick={() => { setReview(undefined); setStep(1); }}>Редактирай</button>
          <button className="secondary" disabled={disabled} type="button" onClick={cancel}>Откажи покупката</button>
          <button disabled={disabled} type="button" onClick={() => setStep(3)}>Към плащане</button>
        </div>
      </section> : <section className="panel form">
        <h2>Плащане</h2>
        {payment.error ? <Notice>{payment.error}</Notice> :
          payment.value?.stripe ? <p>Плащането с карта се извършва в Stripe. Билетите ще се появят след потвърждение.</p> :
          payment.value?.demo ? <Notice>Тестово плащане. Няма да бъдат таксувани реални средства.</Notice> :
            payment.value ? <Notice>Плащането е недостъпно.</Notice> : <Loading/>}
        <div className="actions">
          <button className="secondary" disabled={disabled} onClick={() => { setError(""); setStep(2); }}>Назад</button>
          <button className="secondary" disabled={disabled} onClick={cancel}>Откажи покупката</button>
          <button disabled={disabled || !(payment.value?.demo || payment.value?.stripe)} onClick={pay}>
            <CreditCard size={19} aria-hidden="true"/>
            {busy ? "Обработка…" : payment.value?.stripe ? "Плати с карта" : "Плати тестово"}
          </button>
        </div>
      </section>}
      </motion.div>
    </div>}
  </>;
}


function purchaseId() {
  // getRandomValues also works when a phone opens the LAN development address over HTTP.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

function seatLabel(seat: string | null) {
  if (!seat || seat === "—") return "Без избрано място";
  const [coach, number] = seat.split("-");
  return `Вагон ${coach}, място ${number}`;
}

export function TicketCard({ ticket, refresh }: { ticket: Ticket; refresh?: () => void }) {
  const [now] = useState(() => Date.now());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const qrDialog = useRef<HTMLDialogElement>(null);
  const qrTitle = useId();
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

  return <article className="panel ticket boarding-pass">
    <div className="ticket-details">
      <div className="result-meta"><Status tone={ticket.status === "valid" && !expired ? "good" : ""}>
        {ticket.status === "valid" && !expired ? <CheckCircle2 size={15} aria-hidden="true"/> : <Clock3 size={15} aria-hidden="true"/>}
        {expired ? "Изтекъл" : status[ticket.status]}</Status>
        <span><TrainFront size={16} aria-hidden="true"/> Влак {ticket.legs.map(leg => leg.id).join(" / ")}</span></div>
      <TripTimes trip={ticket}/>
      <p>{localTime(ticket.departure_at)} · {ticket.klass} клас · {money(ticket.price)}</p>
      <strong>{ticket.name}</strong>
      {ticket.seat !== "Свободно" && <p>Място: {ticket.seat.split(" / ").map(seat => seatLabel(seat.replace(":", "-"))).join(" / ")}</p>}
      {ticket.legs.length > 1 && <p>Прекачване на гара {ticket.legs[0].to}</p>}
      {error && <Notice>{error}</Notice>}
      {refresh && ticket.status === "valid" && !expired && <button type="button" className="secondary refund" disabled={busy} onClick={refund}>Върни билета</button>}
    </div>
    <div className="boarding-stub">
      <button type="button" onClick={() => qrDialog.current?.showModal()}><QrCode size={20} aria-hidden="true"/>Покажи QR</button>
    </div>
    <dialog ref={qrDialog} className="qr-dialog" aria-labelledby={qrTitle}>
      <header><h2 id={qrTitle}>QR код на билета</h2><button type="button" className="secondary map-tool" autoFocus
        aria-label="Затвори QR" onClick={() => qrDialog.current?.close()}><X size={20} aria-hidden="true"/></button></header>
      <p>{ticket.from} → {ticket.to}</p>
      <div className="ticket-qr">
        <QRCodeCanvas value={ticket.code} size={272} marginSize={4} level="M" title="QR код на билета"/>
        <code>{ticket.code}</code>
      </div>
    </dialog>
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
