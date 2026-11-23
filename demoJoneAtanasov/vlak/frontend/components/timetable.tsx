"use client";

import { ArrowLeftRight, CalendarDays, Clock3, TrainFront } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { euros as money, localDate } from "../lib/api";
import type { Station, Trip } from "../lib/types";
import { Heading, Loading, Notice, Status, useResource } from "./shared";

export function SearchForm({ a = "София", b = "Бургас", date = "" }: { a?: string; b?: string; date?: string }) {
  const [from, setFrom] = useState(a);
  const [to, setTo] = useState(b);
  const [day, setDay] = useState(date);
  const router = useRouter();
  const stations = useResource<Station[]>("/stations");
  const options = stations.value?.map(station => station.name) ?? [a, b];
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push("/timetable?" + new URLSearchParams({ a: from, b: to, date: day || localDate() }));
  }

  return <>
    <form className="search-form" onSubmit={search}>
      <label>От<select name="a" value={from} onChange={event => setFrom(event.target.value)}>
        {options.map(name => <option key={name}>{name}</option>)}
      </select></label>
      <button className="swap secondary" type="button" aria-label="Размени гарите" onClick={() => { setFrom(to); setTo(from); }}>
        <ArrowLeftRight size={20} aria-hidden="true"/>
      </button>
      <label>До<select name="b" value={to} onChange={event => setTo(event.target.value)}>
        {options.map(name => <option key={name}>{name}</option>)}
      </select></label>
      <label>Дата<input name="date" type="date" value={day} onChange={event => setDay(event.target.value)}/></label>
      <button disabled={from === to || !stations.value}><CalendarDays size={19} aria-hidden="true"/>Покажи влакове</button>
    </form>
    {stations.error && <Notice>{stations.error}</Notice>}
  </>;
}

export function TripTimes({ trip }: { trip: Trip }) {
  const tomorrow = trip.departure_at.slice(0, 10) !== trip.arrival_at.slice(0, 10);
  return <div className="journey">
    <div><strong>{trip.leave}</strong><span>{trip.from}</span></div>
    <div className="journey-line"><TrainFront size={18} aria-hidden="true"/></div>
    <div><strong>{trip.arrive} {tomorrow && <small>+1 ден</small>}</strong><span>{trip.to}</span></div>
  </div>;
}

export function Timetable() {
  const query = useSearchParams();
  const a = query.get("a") || "София";
  const b = query.get("b") || "Бургас";
  const date = query.get("date") || "";
  const results = useResource<Trip[]>(date ? "/trips?" + new URLSearchParams({ a, b, date }) : undefined);
  return <>
    <Heading title="Разписание">Планирайте пътуването си по демонстрационното разписание.</Heading>
    <section className="panel"><SearchForm key={`${a}/${b}/${date}`} a={a} b={b} date={date}/></section>
    {date && !results.value && !results.error && <Loading/>}
    {results.error && <Notice>{results.error}</Notice>}
    {results.value?.length === 0 && <section className="panel empty"><h2>Няма предстоящи курсове</h2><p>Изберете друга дата или маршрут.</p></section>}
    {!!results.value?.length && <section className="results" aria-label="Намерени пътувания">
      <h2>{results.value.length} намерени пътувания</h2>
      {results.value.map((trip, index) => <motion.article key={trip.id} className="panel result"
        initial={{ opacity: .65, y: 8 }} whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }} transition={{ delay: Math.min(index, 4) * .025, duration: .18 }}>
        <div>
          <div className="result-meta"><Status>{trip.transfers ? "1 прекачване" : "Директен"}</Status>
            <span><Clock3 size={16} aria-hidden="true"/> {trip.minutes} мин</span>
            {trip.legs.some(leg => leg.delay > 0) && <Status tone="warning">Има закъснение</Status>}
          </div>
          <TripTimes trip={trip}/>
          <ul className="segments">{trip.legs.map(leg => <li key={leg.course}>
            Влак {leg.id} · {leg.leave} {leg.from} → {leg.arrive} {leg.to}
            {leg.delay > 0 && <span className="delay"> +{leg.delay} мин</span>}
          </li>)}</ul>
        </div>
        <div className="result-action"><strong>{money(trip.price2)}</strong><span>2 клас</span>
          <Link className="button" href={"/purchase?" + new URLSearchParams({ a, b, date, trip: trip.id })}>Избери</Link>
        </div>
      </motion.article>)}
    </section>}
  </>;
}
