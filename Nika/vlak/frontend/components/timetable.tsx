"use client";

import { ChevronDown, Clock3, Route, TrainFront, TriangleAlert } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { euros as money, localDate } from "../lib/api";
import type { Line, Station, Trip } from "../lib/types";
import { PlannerFields, type JourneyDraft } from "./planner-fields";
import { RailMap } from "./rail-map";
import { Heading, Notice, Status, useResource } from "./shared";

const noStations: Station[] = [];
const noLines: Line[] = [];

export function SearchForm({ a = "София", b = "Бургас", date = "" }: { a?: string; b?: string; date?: string }) {
  const [draft, setDraft] = useState<JourneyDraft>({ from: a, to: b, day: date });
  const router = useRouter();
  const stations = useResource<Station[]>("/stations");
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push("/timetable?" + new URLSearchParams({ a: draft.from, b: draft.to, date: draft.day || localDate() }));
  }

  return <>
    <PlannerFields draft={draft} stations={stations.value} onChange={setDraft} onSearch={search}/>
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
  const signature = `${a}/${b}/${date}`;
  const [expanded, setExpanded] = useState<{ signature: string; id: string }>();
  const results = useResource<Trip[]>(date ? "/trips?" + new URLSearchParams({ a, b, date }) : undefined);
  const stations = useResource<Station[]>(date ? "/stations" : undefined);
  const lines = useResource<Line[]>(date ? "/lines" : undefined);
  const selected = expanded?.signature === signature ? results.value?.find(trip => trip.id === expanded.id) : undefined;

  return <>
    <Heading title="Разписание">Изберете маршрут и дата. Часовете са по местно време.</Heading>
    <section className="panel"><SearchForm key={signature} a={a} b={b} date={date}/></section>
    {date && !results.value && !results.error && <TimetableLoading/>}
    {results.error && <Notice>{results.error}</Notice>}
    {results.value?.length === 0 && <section className="panel empty"><h2>Няма предстоящи курсове</h2><p>Изберете друга дата или маршрут.</p></section>}
    {!!results.value?.length && <div className="schedule-grid">
      <section className="results" aria-label="Намерени пътувания">
        <h2>{results.value.length} намерени пътувания</h2>
        {results.value.map((trip, index) => <Departure key={trip.id} trip={trip} index={index}
          selected={selected?.id === trip.id} toggle={() => setExpanded(selected?.id === trip.id ? undefined :
            { signature, id: trip.id })}
          purchase={"/purchase?" + new URLSearchParams({ a, b, date, trip: trip.id })}/>)}
      </section>
      <aside id="timetable-map" className="panel map-panel schedule-map">
        <header className="map-panel-header"><div className="planner-heading"><Route size={20} aria-hidden="true"/>
          <h2>Маршрут</h2></div></header>
        {selected ? <RailMap stations={stations.value ?? noStations} lines={lines.value ?? noLines} route={selected.via}/> :
          <p className="map-hint">Отвори „Спирки и маршрут“, за да видиш курса на картата.</p>}
      </aside>
    </div>}
  </>;
}

function TimetableLoading() {
  return <section className="results" role="status" aria-label="Зареждане на разписание">
    {[0, 1, 2].map(number => <div className="panel result result-placeholder" key={number}>
      <div className="skeletons"><i/><i/><i/></div><div className="skeletons"><i/><i/></div>
    </div>)}
  </section>;
}

function Departure({ trip, index, selected, toggle, purchase }: {
  trip: Trip; index: number; selected: boolean; toggle: () => void; purchase: string;
}) {
  const id = useId();
  const reduce = useReducedMotion();
  const milliseconds = reduce ? 0 : .24;
  const hasDelay = trip.legs.some(leg => leg.delay > 0);

  return <motion.article className="panel departure" data-selected={selected}
    initial={reduce ? false : { opacity: .65, y: 8 }} animate={{ opacity: 1, y: 0 }}
    transition={{ duration: milliseconds, delay: reduce ? 0 : Math.min(index, 5) * .035 }}>
    <div className="result">
      <div>
        <div className="result-meta">
          <Status>{trip.transfers ? "1 прекачване" : "Директен"}</Status>
          <span><Clock3 size={15} aria-hidden="true"/> {trip.minutes} мин</span>
          {hasDelay && <Status tone="warning"><TriangleAlert size={14} aria-hidden="true"/> Има закъснение</Status>}
        </div>
        <TripTimes trip={trip}/>
        <p className="train-id">Влак {trip.legs.map(leg => leg.id).join(" / ")}</p>
      </div>
      <div className="result-action"><strong>{money(trip.price2)}</strong><span>2 клас</span>
        <Link className="button" href={purchase}>Избери</Link>
        <Link className="button button-secondary" href={purchase + "&round=1"}>Двупосочен билет</Link>
      </div>
    </div>
    <button className="route-toggle secondary" type="button" aria-expanded={selected} aria-controls={id} onClick={toggle}>
      Спирки и маршрут <ChevronDown size={17} aria-hidden="true"/>
    </button>
    <div id={id}>
      <AnimatePresence initial={false}>
        {selected && <motion.div className="stop-expansion" initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: milliseconds }}>
          {trip.legs.map(leg => <section key={leg.course} className="stop-section">
            <h3>{leg.id}{leg.delay > 0 && <span className="delay"> · +{leg.delay} мин</span>}</h3>
            <ol className="station-timeline">
              {leg.via.map((stop, position) => <motion.li key={stop}
                initial={reduce ? false : { opacity: .55, x: -5 }} animate={{ opacity: 1, x: 0 }}
                transition={{ duration: milliseconds, delay: reduce ? 0 : Math.min(position, 7) * .04 }}>
                <strong>{stop}</strong>
                {position === 0 ? <time>{leg.leave}</time> :
                  position === leg.via.length - 1 ? <time>{leg.arrive}</time> : null}
              </motion.li>)}
            </ol>
          </section>)}
          <a className="schedule-map-jump" href="#timetable-map">Към картата</a>
        </motion.div>}
      </AnimatePresence>
    </div>
  </motion.article>;
}
