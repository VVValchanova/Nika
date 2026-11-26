"use client";

import { MapPin, Route, TrainFront } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { localDate } from "../lib/api";
import type { Line, Station, Trip } from "../lib/types";
import { PlannerFields, type JourneyDraft, type StationField } from "./planner-fields";
import { RailMap } from "./rail-map";
import { Notice, useResource } from "./shared";

const quickStops = ["София", "Пловдив", "Варна", "Бургас", "Стара Загора"];
const defaultStations: Station[] = [];
const defaultLines: Line[] = [];
const noRoute: string[] = [];

export function HomePlanner() {
  const router = useRouter();
  const [draft, setDraft] = useState<JourneyDraft>({ from: "София", to: "Бургас", day: "" });
  const [active, setActive] = useState<StationField>("to");
  const [picked, setPicked] = useState<{ query: string; id: string }>();
  const stations = useResource<Station[]>("/stations");
  const lines = useResource<Line[]>("/lines");
  const day = draft.day || localDate();
  const query = new URLSearchParams({ a: draft.from, b: draft.to, date: day }).toString();
  const previews = useResource<Trip[]>(draft.from !== draft.to && stations.value ? "/trips?" + query : undefined);
  const selected = picked?.query === query ? previews.value?.find(trip => trip.id === picked.id) : undefined;
  const selectedRoute = useMemo(() => selected?.via ?? (
    draft.from === draft.to ? noRoute : [draft.from, draft.to]
  ), [selected, draft.from, draft.to]);

  function choose(name: string) {
    const other = active === "from" ? "to" : "from";
    if (draft[other] === name) {
      setActive(other);
      return;
    }
    setDraft(value => ({ ...value, [active]: name }));
    if (active === "from") setActive("to");
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push("/timetable?" + query);
  }

  return <div className="planner-grid">
    <section className="panel planner-panel" aria-labelledby="planner-title">
      <div className="planner-heading"><Route size={23} aria-hidden="true"/><h2 id="planner-title">Планирай пътуване</h2></div>
      <PlannerFields draft={draft} stations={stations.value} onChange={setDraft} onFocus={setActive} onSearch={search} stacked/>
      {stations.error && <Notice>{stations.error}</Notice>}
      <div className="quick-stops" aria-label={active === "from" ? "Бърз избор на начална гара" : "Бърз избор на крайна гара"}>
        <p>Бърз избор за <strong>„{active === "from" ? "От" : "До"}“</strong></p>
        <div>{quickStops.map(city => <button type="button" key={city} className="secondary"
          aria-pressed={draft[active] === city} onClick={() => choose(city)} disabled={!stations.value}>{city}</button>)}</div>
      </div>
    </section>
    <section className="panel map-panel" aria-labelledby="planner-map-title">
      <header className="map-panel-header"><div className="planner-heading"><MapPin size={21} aria-hidden="true"/>
        <h2 id="planner-map-title">Карта на България</h2></div>
        <Link href="/radar">Към радара</Link>
      </header>
      <RailMap stations={stations.value ?? defaultStations} lines={lines.value ?? defaultLines}
        route={selectedRoute} onStation={choose}/>
      <div className="map-panel-footer">
        <span><TrainFront size={17} aria-hidden="true"/> {draft.from} <span aria-hidden="true">→</span> {draft.to}</span>
        {!!previews.value?.length && <label className="map-course">
          <span>Покажи курс</span>
          <select aria-label="Покажи курс" value={selected?.id ?? ""} onChange={event => setPicked({ query, id: event.target.value })}>
            <option value="">Избери час</option>
            {previews.value.map(trip => <option value={trip.id} key={trip.id}>{trip.leave} · {trip.id}</option>)}
          </select>
        </label>}
      </div>
    </section>
  </div>;
}
