"use client";

import { useLocale, useRailCopy, useTranslations } from "../../components/locale";

import { ArrowUpRight, MapPin, Radar, TrainFront, TriangleAlert, X } from "lucide-react";
import "../journeys.css";
import "./radar.css";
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
const officialRadar = "https://radar.bdz.bg/bg";
const officialCatalog = "https://sipbg.gov.bg/bgnap/portal/bg/catalog/710c84db-9f73-46b2-9731-d0df793a6133";
type OfficialFeed = { enabled: boolean; trains: TrainPosition[]; terms_url?: string };

export default function Page() {
  const t = useTranslations();
  const display = useRailCopy();
  const locale = useLocale();
  const stations = useResource<Station[]>("/stations");
  const lines = useResource<Line[]>("/lines");
  const [trains, setTrains] = useState<TrainPosition[]>();
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"demo" | "official">("demo");
  const [feed, setFeed] = useState<OfficialFeed>();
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
        const official = mode === "official" ? await api<OfficialFeed>("/live/bdz") : undefined;
        const items = official ? official.trains : await api<TrainPosition[]>("/live");
        if (active) setFeed(official);
        if (active) { setTrains(items); setError(""); }
      } catch (error) {
        if (active) { setError(message(error)); setTrains(undefined); }
      } finally {
        if (active) timer = setTimeout(poll, mode === "official" ? 30000 : 15000);
      }
    }
    void poll();
    return () => { active = false; clearTimeout(timer); };
  }, [mode]);

  const visible = useMemo(() => trains?.filter(train => (!line || train.line === line) &&
    (train.label || train.id).toLowerCase().includes(number.trim().toLowerCase())) ?? [], [trains, line, number]);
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

  function selectMode(next: typeof mode) {
    if (next === mode) return;
    setTrains(undefined);
    setFeed(undefined);
    setError("");
    setLine("");
    setPicked("");
    setStation("");
    setMode(next);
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
    <Heading title={t("ui.train-radar")}>{t("ui.select-a-train-on-the")}</Heading>
    <section className="radar-source" aria-label={t("ui.position-data-source")}>
      <div>
        <button type="button" className="secondary" aria-pressed={mode === "demo"} onClick={() => selectMode("demo")}>{t("ui.demo-map")}</button>
        <button type="button" className="secondary" aria-pressed={mode === "official"} onClick={() => selectMode("official")}>{t("ui.bdz-data")}</button>
      </div>
      <a href={officialRadar} target="_blank" rel="noopener noreferrer">{t("ui.official-bdz-radar")} <ArrowUpRight size={17} aria-hidden="true"/></a>
    </section>
    {mode === "official" && <div className="radar-credit">
      {feed?.enabled === false && <p>{t("ui.the-official-feed-is-not")}</p>}
      <a href={officialCatalog} target="_blank" rel="noopener noreferrer">{t("ui.data-source-bdz-and-the")}</a>
      {feed?.terms_url && <> · <a href={feed.terms_url} target="_blank" rel="noopener noreferrer">{t("ui.terms-of-use")}</a></>}
    </div>}
    {(error || stations.error || lines.error) && <Notice>{error || stations.error || lines.error}</Notice>}
    <div className="radar-layout">
      <section className="panel map-panel radar-map" aria-label={t("ui.train-map")}>
        <header className="map-panel-header">
          <div className="planner-heading"><Radar size={21} aria-hidden="true"/><h2>{t("ui.trains-in-motion")}</h2></div>
          {mode === "demo" ? <Status tone="warning">{t("ui.demo")}</Status> : feed?.enabled && <Status>{t("ui.bdz-positions")}</Status>}
        </header>
        <RailMap stations={stations.value ?? noStations} lines={mode === "demo" ? shownLines : noLines} trains={visible} route={route}
          selectedTrain={selected?.id} onTrain={select} onStation={name => { setPicked(""); setStation(name); }}/>
      </section>
      <aside className="radar-side">
        <AnimatePresence initial={false}>
          {(selected || station) && <motion.section key={selected?.id || station} className="panel train-sheet"
            initial={reduce ? false : { opacity: .5, y: 24 }} animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 1 } : { opacity: 0, y: 24 }} transition={{ duration: reduce ? 0 : .26 }}
            aria-label={t("ui.selection-details")}>
            <header><div className="planner-heading"><MapPin size={18} aria-hidden="true"/><h2>{selected ? t("ui.train-0", selected.label || selected.id) : display(station)}</h2></div>
              <button className="secondary map-tool" type="button" aria-label={t("ui.close-details")}
                onClick={() => { setPicked(""); setStation(""); }}><X size={18} aria-hidden="true"/></button>
            </header>
            {selected ? <div className="train-detail">
              {route.length > 1 && <p className="train-route">{display(route[0])} → {display(route.at(-1) ?? "")}</p>}
              {selected.next && <p><strong>{t("ui.next-station")}</strong><br/>{display(selected.next)} {t("ui.in")} {selected.eta} {t("ui.min")}</p>}
              <div className="result-meta">
                {selected.delay !== undefined && <Status tone={selected.delay ? "warning" : "good"}>{selected.delay > 0 && <TriangleAlert size={14} aria-hidden="true"/>}
                  {selected.delay ? t("ui.0-min", selected.delay) : t("ui.on-time")}</Status>}
                {selected.demo ? <Status>{t("ui.demo")}</Status> : selected.updated_at && <span>{t("ui.updated")} {localTime(selected.updated_at, locale)}</span>}
              </div>
            </div> : <p>{t("ui.lines")} {lines.value?.filter(item => item.stops.includes(station)).map(item => item.id).join(", ") || "—"}</p>}
          </motion.section>}
        </AnimatePresence>
        <section className="panel radar-filters" aria-label={t("ui.radar-filters")}>
          {mode === "demo" && <label>{t("ui.line")}<select aria-label={t("ui.line")} value={line} onChange={event => { setLine(event.target.value); setPicked(""); }}>
            <option value="">{t("ui.all-lines")}</option>{lines.value?.map(item => <option key={item.id}>{item.id}</option>)}
          </select></label>}
          <label>{t("ui.train-number")}<input placeholder={mode === "demo" ? t("ui.for-example-l1f") : t("ui.train-number-122")} value={number} onChange={event => setNumber(event.target.value)}/></label>
        </section>
        <section className="panel train-list-panel">
          <h2>{t("ui.matching-trains")}</h2>
          {!trains && !error && <Loading/>}
          {!!trains && !visible.length && feed?.enabled !== false && <p>{t("ui.no-trains-match-these-filters")}</p>}
          <div className="train-list">{visible.map(train => <button type="button" key={train.id}
            aria-pressed={picked === train.id} className="secondary" onClick={() => select(train.id)}>
            <TrainFront size={17} aria-hidden="true"/><span>{train.label || train.id}{train.to && <small> {t("ui.to")} {display(train.to)}</small>}</span>
            {!!train.delay && <span className="delay">+ {train.delay} {t("ui.min")}</span>}
          </button>)}</div>
        </section>
      </aside>
    </div>
  </>;
}
