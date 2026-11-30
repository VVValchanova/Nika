"use client";

import { useRouter } from "next/navigation";
import { MessageCircle, QrCode, Search, Ticket } from "lucide-react";
import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { localDate } from "../lib/api";
import type { Article, Line, Station, Trip } from "../lib/types";
import { PlannerFields, type JourneyDraft, type StationField } from "./planner-fields";
import { RailMap } from "./rail-map";
import { Notice, useResource } from "./shared";
import { Bento, BentoCard } from "./ui/Bento";
import { FlapText } from "./ui/FlapText";
import { LiveDot } from "./ui/LiveDot";
import { RailCanvas } from "./ui/RailCanvas";

const quickStops = ["София", "Пловдив", "Варна", "Бургас", "Стара Загора"];
const cycle = ["до Варна.", "до Бургас.", "до Пловдив.", "до Русе.", "до Видин."];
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

  function update(next: JourneyDraft) {
    setTouched(true);
    setDraft(next);
  }

  function choose(name: string) {
    update({ ...draft, [active]: name });
    if (active === "from") setActive("to");
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push("/timetable?" + query);
  }

  return <div className="home">
    <section className="hero" aria-labelledby="hero-title">
      <RailCanvas stations={stations.value ?? noStations} lines={lines.value ?? noLines}
        route={touched ? selectedRoute : noRoute}/>
      <div className="hero-vignette" aria-hidden="true"/>
      <div className="hero-inner">
        <div className="hero-copy">
          <p className="eyebrow hero-eyebrow"><LiveDot/> <span>Демонстрационна мрежа</span></p>
          <h1 id="hero-title">
            <span className="hero-kicker">Следваща спирка</span>
            <span className="hero-line">България</span>
            <span className="hero-line hero-flap"><HeroDestination stopped={touched} to={draft.to}/></span>
          </h1>
          <p className="hero-lede">Разписания, тестови билети с QR код и влаковете на картата. Без опашка на гишето.</p>
        </div>
        <div className="hero-planner" id="trip-planner" tabIndex={-1}>
          <h2 className="sr-only">Планирай пътуване</h2>
          <PlannerFields variant="hero" draft={draft} stations={stations.value} onChange={update} onFocus={setActive} onSearch={search}/>
          {stations.error && <Notice>{stations.error}</Notice>}
          <div className="quick-stops" role="group" aria-label={active === "from" ? "Бърз избор на начална гара" : "Бърз избор на крайна гара"}>
            <span className="eyebrow">{active === "from" ? "От" : "До"}</span>
            {quickStops.map(city => <button type="button" key={city} className="chip"
              aria-pressed={draft[active] === city} onClick={() => choose(city)} disabled={!stations.value}>{city}</button>)}
          </div>
        </div>
      </div>
    </section>

    <Flow>
      <section className="home-section map-section" aria-labelledby="map-title">
        <header className="section-head">
          <span className="eyebrow rail-node">01 · Маршрут</span>
          <h2 id="map-title">Карта на България</h2>
          <p>Докосни гара, за да я избереш. Превключи на 3D за релефа.</p>
        </header>
        <div className="map-stage">
          <RailMap stations={stations.value ?? noStations} lines={lines.value ?? noLines} route={selectedRoute} onStation={choose}/>
        </div>
        <div className="board-strip" aria-label="Избран маршрут">
          <div className="board-route">
            <span className="eyebrow">Отправление</span>
            <FlapText className="board-station" text={draft.from}/>
          </div>
          <span className="board-arrow" aria-hidden="true"><i/></span>
          <div className="board-route">
            <span className="eyebrow">Пристигане</span>
            <FlapText className="board-station" text={draft.to}/>
          </div>
          <div className="board-course">
            {previews.value?.length ? <label><span className="eyebrow">Курс</span>
              <select aria-label="Покажи курс" value={selected?.id ?? ""} onChange={event => setPicked({ query, id: event.target.value })}>
                <option value="">Избери час</option>
                {previews.value.map(trip => <option value={trip.id} key={trip.id}>{trip.leave} · {trip.id}</option>)}
              </select></label> : <span className="board-empty">{draft.from === draft.to ? "Избери различни гари" : "Няма курсове за деня"}</span>}
          </div>
        </div>
      </section>

      <section className="home-section" aria-labelledby="road-title">
        <header className="section-head">
          <span className="eyebrow rail-node">02 · По пътя</span>
          <h2 id="road-title">Всичко за пътуването</h2>
        </header>
        <RoadBento stations={stations.value ?? noStations} lines={lines.value ?? noLines}/>
      </section>

      <section className="home-section" aria-labelledby="how-title">
        <header className="section-head">
          <span className="eyebrow rail-node">03 · Как работи</span>
          <h2 id="how-title">Три спирки до билета</h2>
        </header>
        <ol className="steps">
          <li><span className="step-number">01</span><Search size={20} aria-hidden="true"/><h3>Намери</h3>
            <p>Избери гари и дата. Разписанието показва часове, прекачвания и цена.</p></li>
          <li><span className="step-number">02</span><Ticket size={20} aria-hidden="true"/><h3>Плати тестово</h3>
            <p>Добави пътниците и място. Плащането е демонстрационно, без реални средства.</p></li>
          <li><span className="step-number">03</span><QrCode size={20} aria-hidden="true"/><h3>Покажи QR</h3>
            <p>Билетът е в „Моите билети“. Кондукторът сканира кода и потвърждава пътуването.</p></li>
        </ol>
        {stations.value && lines.value && <dl className="facts">
          <div><dt>гари в разписанието</dt><dd>{stations.value.length}</dd></div>
          <div><dt>демо линии</dt><dd>{lines.value.length}</dd></div>
        </dl>}
      </section>
    </Flow>

    <aside className="demo-band" aria-labelledby="demo-title">
      <h2 id="demo-title" className="eyebrow">Честно казано</h2>
      <p>Nika е демонстрационен проект. Разписанията и плащанията са тестови. За реално пътуване използвайте <a href="https://www.bdz.bg/">сайта на БДЖ</a>.</p>
    </aside>
  </div>;
}

function HeroDestination({ stopped, to }: { stopped: boolean; to: string }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (stopped || reduce) return;
    const timer = window.setInterval(() => setIndex(value => (value + 1) % cycle.length), 3200);
    return () => window.clearInterval(timer);
  }, [stopped, reduce]);
  return <FlapText text={stopped ? `до ${to}.` : cycle[index]}/>;
}

/** „The Line“: one rail that draws itself as the page scrolls, linking every section. */
function Flow({ children }: { children: ReactNode }) {
  const target = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target, offset: ["start 85%", "end 60%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: .001 });
  return <div className="flow" ref={target}>
    <svg className="the-line" viewBox="0 0 24 1000" preserveAspectRatio="none" aria-hidden="true">
      <path className="the-line-track" d="M12 0 V1000"/>
      <motion.path className="the-line-lit" d="M12 0 V1000" style={{ pathLength: progress }}/>
    </svg>
    {children}
  </div>;
}

function RoadBento({ stations, lines }: { stations: Station[]; lines: Line[] }) {
  const news = useResource<Article[]>("/news");
  const latest = news.value?.[0];
  return <Bento>
    <BentoCard href="/radar" size="lg" title="Радар" eyebrow={<LiveDot/>}
      art={<RailCanvas stations={stations} lines={lines} align="center"/>}>
      Виж влаковете в движение, следващата гара и закъсненията.
    </BentoCard>
    <BentoCard href="/tickets" title="Моите билети" eyebrow="QR · e-билет"
      art={<div className="art-tickets"><i/><i/><i/></div>}>
      Отвори електронния билет и QR кода за проверка.
    </BentoCard>
    <BentoCard href="/assistant" title="Помощник Nika" eyebrow={<><MessageCircle size={13} aria-hidden="true"/> Чат</>}
      art={<div className="art-chat"><p>Кога има влак до Бургас?</p><p>Следващият е в 08:10 от София.</p></div>}>
      Попитай за курс, билет или проследяване.
    </BentoCard>
    <BentoCard href="/news" size="wide" title="Съобщения" eyebrow={latest ? <time dateTime={latest.published}>{latest.published}</time> : "Новини"}
      art={<div className="art-board"><i/><i/><i/></div>}>
      {latest ? latest.title : "Новини и промени в движението."}
    </BentoCard>
  </Bento>;
}
