"use client";

import { ArrowUpRight, Clock3, MapPin, Route, TrainFront } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { euros, localDate } from "../lib/api";
import type { Line, Station, Trip } from "../lib/types";
import { PlannerFields, type JourneyDraft, type StationField } from "./planner-fields";
import { RailMap } from "./rail-map";
import { Notice, useResource } from "./shared";

const quickStops = ["София", "Пловдив", "Варна", "Бургас", "Стара Загора"];
const defaultStations: Station[] = [];
const defaultLines: Line[] = [];
const noRoute: string[] = [];

export function HomePlanner({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [draft, setDraft] = useState<JourneyDraft>({ from: "София", to: "Бургас", day: "" });
  const [active, setActive] = useState<StationField>("to");
  const [picked, setPicked] = useState<{ query: string; id: string }>();
  const [revision, setRevision] = useState(0);
  const stations = useResource<Station[]>("/stations", revision);
  const lines = useResource<Line[]>("/lines");
  const day = draft.day || localDate();
  const query = new URLSearchParams({ a: draft.from, b: draft.to, date: day }).toString();
  const canSearch = draft.from !== draft.to && Boolean(stations.value);
  const previews = useResource<Trip[]>(canSearch ? "/trips?" + query : undefined, revision);
  const selected = picked?.query === query ? previews.value?.find(trip => trip.id === picked.id) : undefined;
  const selectedRoute = useMemo(() => selected?.via ?? (
    draft.from === draft.to ? noRoute : [draft.from, draft.to]
  ), [selected, draft.from, draft.to]);

  function choose(name: string) {
    setDraft(value => ({ ...value, [active]: name }));
    if (active === "from") setActive("to");
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push("/timetable?" + query);
  }

  return <div className="route-workspace">
    <div className="route-search-column">
    {children}
    <section id="trip-planner" className="panel planner-panel" tabIndex={-1} aria-labelledby="planner-title">
      <div className="planner-heading"><Route size={23} aria-hidden="true"/><h2 id="planner-title">Планирай пътуване</h2></div>
      <PlannerFields draft={draft} stations={stations.value} onChange={setDraft} onFocus={setActive} onSearch={search} stacked/>
      {stations.error && <div className="route-recovery">
        <Notice>{stations.error}</Notice>
        <button type="button" className="secondary" onClick={() => setRevision(value => value + 1)}>Опитай отново</button>
      </div>}
      <div className="quick-stops" aria-label={active === "from" ? "Бърз избор на начална гара" : "Бърз избор на крайна гара"}>
        <p>Бърз избор за <strong>„{active === "from" ? "От" : "До"}“</strong></p>
        <div>{quickStops.map(city => <button type="button" key={city} className="secondary"
          aria-pressed={draft[active] === city} onClick={() => choose(city)} disabled={!stations.value}>{city}</button>)}</div>
      </div>
    </section>
    </div>
    <section className="panel map-panel route-map-panel" aria-labelledby="planner-map-title">
      <header className="map-panel-header"><div className="planner-heading"><MapPin size={21} aria-hidden="true"/>
        <h2 id="planner-map-title">Карта на България</h2></div>
        <Link href="/radar">Към радара <ArrowUpRight size={16} aria-hidden="true"/></Link>
      </header>
      <RailMap stations={stations.value ?? defaultStations} lines={lines.value ?? defaultLines}
        route={selectedRoute} onStation={choose}/>
      <div className="route-inspector">
        <div className="route-inspector-bar">
          <h3><TrainFront size={18} aria-hidden="true"/> {draft.from} <span aria-hidden="true">→</span> {draft.to}</h3>
          <label className="map-course">
            <span>Покажи курс</span>
            <select aria-label="Покажи курс" disabled={!previews.value?.length} value={selected?.id ?? ""}
              onChange={event => setPicked({ query, id: event.target.value })}>
              <option value="">{canSearch && !previews.value && !previews.error ? "Зареждане…" : "Избери час"}</option>
              {previews.value?.map(trip => <option value={trip.id} key={trip.id}>{trip.leave} · {trip.id}</option>)}
            </select>
          </label>
        </div>
        <div className="route-preview" aria-live="polite">
          {selected ? <div className="route-selected" key={selected.id}>
            <div className="route-facts">
              <strong><Clock3 size={17} aria-hidden="true"/> {selected.leave}–{selected.arrive}</strong>
              <span>{selected.transfers ? "С прекачване" : "Директен"} · {euros(selected.price2)} · 2 клас</span>
            </div>
            <ol className="route-stop-strip" role="list" aria-label="Спирки по маршрута">
              {selected.via.map((name, index) => <li key={index + name}>{name}</li>)}
            </ol>
          </div> : previews.error ? <div className="route-recovery">
            <Notice>{previews.error}</Notice>
            <button type="button" className="secondary" onClick={() => setRevision(value => value + 1)}>Опитай отново</button>
          </div> : (!stations.value && !stations.error) || (canSearch && !previews.value) ?
            <div className="route-skeleton" role="status" aria-label="Зареждане на курсовете"/> :
            <p>{stations.error ? "Курсовете ще се покажат след зареждане на гарите." :
              !canSearch ? "Избери две различни гари." : previews.value?.length ?
              "Избери час, за да видиш цената и междинните спирки." : "Няма курсове за тази дата. Избери друга дата."}</p>}
        </div>
      </div>
    </section>
  </div>;
}
