"use client";
/*
 * Home — the showpiece. The hero Stage hosts the live NetworkField; the planner sits on it.
 * Choosing stations lights that route in the field in real time, and the next three real
 * departures (/api/trips) slide in under the planner with split-flap times.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
import { useMemo, useState, type FormEvent } from "react";
import { euros, localDate } from "../lib/api";
import type { Line, Station, Trip } from "../lib/types";
import { PlannerFields, type JourneyDraft, type StationField } from "./planner-fields";
import { RailMap } from "./rail-map";
import { Notice, useResource } from "./shared";
import { SplitFlap } from "./ui/SplitFlap";
import { Stage } from "./ui/Stage";
import { delayChip } from "./ui/StatusChip";
import { AssistantCallout, DepartureBoard, FinalStage, ForConductors, HowItWorks, NewsStrip, WhatNikaDoes } from "./home-sections";

const NetworkField = dynamic(() => import("./ui/NetworkField").then(module => module.NetworkField), { ssr: false });

const quickStops = ["Пловдив", "Варна", "Бургас", "Русе", "Стара Загора"];
const noStations: Station[] = [];
const noLines: Line[] = [];
const noRoute: string[] = [];

export function Home() {
  const router = useRouter();
  const [draft, setDraft] = useState<JourneyDraft>({ from: "София", to: "Бургас", day: "" });
  const [active, setActive] = useState<StationField>("to");
  const [touched, setTouched] = useState(false);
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
  const delayed = previews.value?.slice(0, 3).some(trip => trip.legs.some(leg => leg.delay > 0));

  function update(next: JourneyDraft) { setTouched(true); setDraft(next); }
  function choose(name: string) {
    update({ ...draft, [active]: name });
    if (active === "from") setActive("to");
  }
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push("/timetable?" + query);
  }

  return <div className="nika-home">
    <Stage className="hero" label="hero-title">
      <NetworkField stations={stations.value ?? noStations} lines={lines.value ?? noLines}
        route={touched ? selectedRoute : noRoute} state={touched && delayed ? "delay" : undefined} focus="top"/>
      <div className="hero-grid">
        <div className="hero-copy">
          <span className="hero-chip"><i aria-hidden="true"/>Влаковете на България в джоба ви</span>
          <h1 id="hero-title">Следваща спирка: <span className="thread-text">навсякъде.</span></h1>
          <p className="hero-lede">Разписание, билет и място във влака за под минута. Кондукторът проверява QR кода за две секунди.</p>
        </div>
        <div className="hero-planner" id="trip-planner" tabIndex={-1}>
          <h2 className="sr-only">Планирай пътуване</h2>
          <PlannerFields variant="stage" draft={draft} stations={stations.value} onChange={update} onFocus={setActive} onSearch={search}/>
          {stations.error && <Notice>{stations.error}</Notice>}
          <div className="quick-stops" role="group" aria-label={active === "from" ? "Бърз избор на начална гара" : "Бърз избор на крайна гара"}>
            {quickStops.map(city => <button type="button" key={city} className="quick-stop"
              aria-pressed={draft[active] === city} onClick={() => choose(city)} disabled={!stations.value}>{city}</button>)}
          </div>
          <AnimatePresence>
            {touched && !!previews.value?.length && <motion.ol className="next-departures" aria-label="Следващи влакове"
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: .35, ease: [.16, 1, .3, 1] }}>
              {previews.value.slice(0, 3).map(trip => <li key={trip.id}>
                <Link href={"/purchase?" + new URLSearchParams({ a: draft.from, b: draft.to, date: day, trip: trip.id })}>
                  <SplitFlap className="nd-time" value={trip.leave}/>
                  <span className="nd-thread" aria-hidden="true"/>
                  <span className="nd-arrive">{trip.arrive}</span>
                  <span className="nd-status">{delayChip(Math.max(0, ...trip.legs.map(leg => leg.delay)))}</span>
                  <span className="nd-price">{euros(trip.price2)}</span>
                  <ArrowRight size={18} aria-hidden="true"/>
                </Link>
              </li>)}
            </motion.ol>}
          </AnimatePresence>
        </div>
      </div>
    </Stage>

    <section className="home-section map-section" aria-labelledby="map-title">
      <header className="section-head">
        <span className="eyebrow">Карта</span>
        <h2 id="map-title">Цялата мрежа, <span className="thread-text">на живо.</span></h2>
        <p>Докоснете гара, за да я изберете. Превключете на 3D за релефа.</p>
      </header>
      <div className="map-panel">
        <RailMap stations={stations.value ?? noStations} lines={lines.value ?? noLines} route={selectedRoute} onStation={choose}/>
        <div className="map-strip">
          <p><strong>{draft.from}</strong> <span aria-hidden="true">→</span> <strong>{draft.to}</strong></p>
          {!!previews.value?.length && <label className="map-course">Покажи курс
            <select aria-label="Покажи курс" value={selected?.id ?? ""} onChange={event => setPicked({ query, id: event.target.value })}>
              <option value="">Избери час</option>
              {previews.value.map(trip => <option value={trip.id} key={trip.id}>{trip.leave} · {trip.id}</option>)}
            </select></label>}
        </div>
      </div>
    </section>

    <DepartureBoard/>
    <HowItWorks/>
    <WhatNikaDoes stations={stations.value ?? noStations} lines={lines.value ?? noLines}/>
    <ForConductors/>
    <AssistantCallout/>
    <NewsStrip/>
    <FinalStage stations={stations.value ?? noStations} lines={lines.value ?? noLines}/>
  </div>;
}
