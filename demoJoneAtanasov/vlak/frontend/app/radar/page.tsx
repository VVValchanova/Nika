"use client";

import { MapPin, Radar, TrainFront, TriangleAlert, X } from "lucide-react";
import "../journeys.css";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { api, localTime, message } from "../../lib/api";
import type { TrainPosition } from "../../lib/rail-map";
import type { Line, Station } from "../../lib/types";
import { RailMap } from "../../components/rail-map";
import { Heading, Loading, Notice, Status, useResource } from "../../components/shared";

const noStations: Station[] = [];
const noLines: Line[] = [];
const noRoute: string[] = [];

export default function Page() {
  const stations = useResource<Station[]>("/stations");
  const lines = useResource<Line[]>("/lines");
  const [trains, setTrains] = useState<TrainPosition[]>();
  const [error, setError] = useState("");
  const [line, setLine] = useState("");
  const [number, setNumber] = useState("");
  const [picked, setPicked] = useState("");
  const [station, setStation] = useState("");
  const reduce = useReducedMotion();

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const items = await api<TrainPosition[]>("/live");
        if (active) { setTrains(items); setError(""); }
      } catch (error) {
        if (active) setError(message(error));
      } finally {
        if (active) timer = setTimeout(poll, 15000);
      }
    }
    void poll();
    return () => { active = false; clearTimeout(timer); };
  }, []);

  const visible = useMemo(() => trains?.filter(train => (!line || train.line === line) &&
    train.id.toLowerCase().includes(number.trim().toLowerCase())) ?? [], [trains, line, number]);
  const selected = visible.find(train => train.id === picked);
  const track = lines.value?.find(item => item.id === selected?.line);
  const route = useMemo(() => {
    if (!track || !selected) return noRoute;
    return selected.to === track.stops[0] ? [...track.stops].reverse() : track.stops;
  }, [track, selected]);
  const shownLines = useMemo(() => lines.value?.filter(item => !line || item.id === line) ?? noLines, [lines.value, line]);

  function select(id: string) {
    setStation("");
    setPicked(id);
  }

  useEffect(() => {
    if (!picked && !station) return;
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") { setPicked(""); setStation(""); }
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [picked, station]);

  return <>
    <Heading title="Радар на влаковете">Избери влак от картата или от списъка, за да видиш следващата гара.</Heading>
    {(error || stations.error || lines.error) && <Notice>{error || stations.error || lines.error}</Notice>}
    <div className="radar-layout">
      <section className="panel map-panel radar-map" aria-label="Карта на влаковете">
        <header className="map-panel-header">
          <div className="planner-heading"><Radar size={21} aria-hidden="true"/><h2>Влакове в движение</h2></div>
          {(!trains || !trains.length || trains.some(train => train.demo)) && <Status tone="warning">Демо</Status>}
        </header>
        <RailMap stations={stations.value ?? noStations} lines={shownLines} trains={visible} route={route}
          selectedTrain={selected?.id} onTrain={select} onStation={name => { setPicked(""); setStation(name); }}/>
      </section>
      <aside className="radar-side">
        <section className="panel radar-filters" aria-label="Филтри на радара">
          <label>Линия<select aria-label="Линия" value={line} onChange={event => { setLine(event.target.value); setPicked(""); }}>
            <option value="">Всички линии</option>{lines.value?.map(item => <option key={item.id}>{item.id}</option>)}
          </select></label>
          <label>Номер на влака<input placeholder="Например L1f" value={number} onChange={event => setNumber(event.target.value)}/></label>
        </section>
        <AnimatePresence initial={false}>
          {(selected || station) && <motion.section key={selected?.id || station} className="panel train-sheet"
            initial={reduce ? false : { opacity: .5, y: 24 }} animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 1 } : { opacity: 0, y: 24 }} transition={{ duration: reduce ? 0 : .26 }}
            aria-label="Подробности за избора">
            <header><div className="planner-heading"><MapPin size={18} aria-hidden="true"/><h2>{selected ? `Влак ${selected.id}` : station}</h2></div>
              <button className="secondary map-tool" type="button" aria-label="Затвори подробностите"
                onClick={() => { setPicked(""); setStation(""); }}><X size={18} aria-hidden="true"/></button>
            </header>
            {selected ? <div className="train-detail">
              {route.length > 1 && <p className="train-route">{route[0]} → {route.at(-1)}</p>}
              <p><strong>Следваща гара</strong><br/>{selected.next} · след {selected.eta} мин</p>
              <div className="result-meta">
                <Status tone={selected.delay ? "warning" : "good"}>{selected.delay > 0 && <TriangleAlert size={14} aria-hidden="true"/>}
                  {selected.delay ? `+${selected.delay} мин` : "Навреме"}</Status>
                {selected.demo ? <Status>Демо</Status> : selected.updated_at && <span>Обновено {localTime(selected.updated_at)}</span>}
              </div>
            </div> : <p>Линии {lines.value?.filter(item => item.stops.includes(station)).map(item => item.id).join(", ") || "—"}</p>}
          </motion.section>}
        </AnimatePresence>
        <section className="panel train-list-panel">
          <h2>Намерени влакове</h2>
          {!trains && !error && <Loading/>}
          {!!trains && !visible.length && <p>Няма влакове по избраните филтри.</p>}
          <div className="train-list">{visible.map(train => <button type="button" key={train.id}
            aria-pressed={picked === train.id} className="secondary" onClick={() => select(train.id)}>
            <TrainFront size={17} aria-hidden="true"/><span>{train.id} <small>към {train.to}</small></span>
            {train.delay > 0 && <span className="delay">+ {train.delay} мин</span>}
          </button>)}</div>
        </section>
      </aside>
    </div>
  </>;
}
