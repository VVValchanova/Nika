"use client";

import { useLocale, useRailCopy, useTranslations } from "./locale";

import { ArrowUpRight, Clock3, MapPin, Route, TrainFront } from "lucide-react";
import Link from "./locale";
import { useRouter } from "./locale";
import { useMemo, useState, type FormEvent } from "react";
import { euros, localDate } from "../lib/api";
import type { Line, Station, Trip } from "../lib/types";
import { PlannerFields, type JourneyDraft, type StationField } from "./planner-fields";
import { RailMap } from "./rail-map";
import { Notice, useResource } from "./shared";

const quickStops = ["София", "Пловдив", "Варна", "Бургас", "Стара Загора"];
const defaultStations: Station[] = [];
const defaultLines: Line[] = [];
const noRoute: string[] = [];

export function HomePlanner() {
  const t = useTranslations();
  const locale = useLocale();
  const display = useRailCopy();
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
    <section id="trip-planner" className="panel planner-panel" tabIndex={-1} aria-labelledby="planner-title">
      <div className="planner-heading"><Route size={23} aria-hidden="true"/><h2 id="planner-title">{t("ui.plan-a-journey")}</h2></div>
      <PlannerFields draft={draft} stations={stations.value} onChange={setDraft} onFocus={setActive} onSearch={search} stacked/>
      {stations.error && <div className="route-recovery">
        <Notice>{stations.error}</Notice>
        <button type="button" className="secondary" onClick={() => setRevision(value => value + 1)}>{t("ui.try-again")}</button>
      </div>}
      <div className="quick-stops" aria-label={active === "from" ? t("ui.choose-a-departure-station-quickly") : t("ui.choose-an-arrival-station-quickly")}>
        <p>{t("ui.quick-pick-for")} <strong>„{active === "from" ? t("ui.from") : t("ui.to-189")}“</strong></p>
        <div>{quickStops.map(city => <button type="button" key={city} className="secondary"
          aria-pressed={draft[active] === city} onClick={() => choose(city)} disabled={!stations.value}>{display(city)}</button>)}</div>
      </div>
    </section>
    </div>
    <section className="panel map-panel route-map-panel" aria-labelledby="planner-map-title">
      <header className="map-panel-header"><div className="planner-heading"><MapPin size={21} aria-hidden="true"/>
        <h2 id="planner-map-title">{t("ui.map-of-bulgaria")}</h2></div>
        <Link href="/radar">{t("ui.open-radar")} <ArrowUpRight size={16} aria-hidden="true"/></Link>
      </header>
      <RailMap stations={stations.value ?? defaultStations} lines={lines.value ?? defaultLines}
        route={selectedRoute} onStation={choose}/>
      <div className="route-inspector">
        <div className="route-inspector-bar">
          <h3><TrainFront size={18} aria-hidden="true"/> {display(draft.from)} <span aria-hidden="true">→</span> {display(draft.to)}</h3>
          <label className="map-course">
            <span>{t("ui.preview-service")}</span>
            <select aria-label={t("ui.preview-service")} disabled={!previews.value?.length} value={selected?.id ?? ""}
              onChange={event => setPicked({ query, id: event.target.value })}>
              <option value="">{canSearch && !previews.value && !previews.error ? t("ui.loading") : t("ui.choose-a-time")}</option>
              {previews.value?.map(trip => <option value={trip.id} key={trip.id}>{trip.leave} · {trip.id}</option>)}
            </select>
          </label>
        </div>
        <div className="route-preview" aria-live="polite">
          {selected ? <div className="route-selected" key={selected.id}>
            <div className="route-facts">
              <strong><Clock3 size={17} aria-hidden="true"/> {selected.leave}–{selected.arrive}</strong>
              <span>{selected.transfers ? t("ui.with-a-change") : t("ui.direct")} · {euros(selected.price2, locale)} {t("ui.second-class")}</span>
            </div>
            <ol className="route-stop-strip" role="list" aria-label={t("ui.stops-along-the-route")}>
              {selected.via.map((name, index) => <li key={index + name}>{display(name)}</li>)}
            </ol>
          </div> : previews.error ? <div className="route-recovery">
            <Notice>{previews.error}</Notice>
            <button type="button" className="secondary" onClick={() => setRevision(value => value + 1)}>{t("ui.try-again")}</button>
          </div> : (!stations.value && !stations.error) || (canSearch && !previews.value) ?
            <div className="route-skeleton" role="status" aria-label={t("ui.loading-services")}/> :
            <p>{stations.error ? t("ui.services-will-appear-after-the") :
              !canSearch ? t("ui.choose-two-different-stations") : previews.value?.length ?
              t("ui.choose-a-time-to-see") : t("ui.no-services-on-this-date")}</p>}
        </div>
      </div>
    </section>
  </div>;
}
