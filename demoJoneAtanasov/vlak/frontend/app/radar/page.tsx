"use client";

import { MapPin, TrainFront } from "lucide-react";
import { useEffect, useState } from "react";
import { api, message } from "../../lib/api";
import type { Line, Station } from "../../lib/types";
import { Heading, Loading, Notice, Status, useResource } from "../../components/shared";

type Train = {
  id: string; line: string; to: string; lat: number; lon: number; next: string;
  eta: number; delay: number; speed: number;
};

function project(lat: number, lon: number) {
  return [42 + (lon - 23.25) / 4.85 * 610, 34 + (43.97 - lat) / 1.98 * 295];
}

export default function Page() {
  const stations = useResource<Station[]>("/stations");
  const lines = useResource<Line[]>("/lines");
  const [trains, setTrains] = useState<Train[]>();
  const [error, setError] = useState("");
  const [line, setLine] = useState("");
  const [number, setNumber] = useState("");
  const [picked, setPicked] = useState("");
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const items = await api<Train[]>("/live");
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

  const visible = trains?.filter(train => (!line || train.line === line) &&
    train.id.toLowerCase().includes(number.trim().toLowerCase())) ?? [];
  const selected = visible.find(train => train.id === picked);
  const coordinates = Object.fromEntries(stations.value?.map(station => [station.name, project(station.lat, station.lon)]) ?? []);

  return <>
    <Heading title="Радар на влаковете">Демонстрационни позиции по линиите, обновявани на 15 секунди.</Heading>
    <section className="panel radar-filters" aria-label="Филтри на радара">
      <label>Линия<select value={line} onChange={event => { setLine(event.target.value); setPicked(""); }}>
        <option value="">Всички линии</option>{lines.value?.map(item => <option key={item.id}>{item.id}</option>)}
      </select></label>
      <label>Номер на влака<input placeholder="Например L1f" value={number} onChange={event => setNumber(event.target.value)}/></label>
    </section>
    {(error || stations.error || lines.error) && <Notice>{error || stations.error || lines.error}</Notice>}
    {!stations.value || !lines.value ? <Loading/> : <div className="radar-grid">
      <section className="map" aria-label="Схематична карта на влаковете">
        <div className="map-heading"><MapPin size={19} aria-hidden="true"/> България <Status tone="warning">Демонстрация</Status></div>
        <div className="map-canvas">
          <svg viewBox="0 0 700 360" role="img" aria-label="Схема на линиите и гарите">
            {lines.value.filter(item => !line || item.id === line).map((item, index) =>
              <polyline key={item.id} points={item.stops.map(name => coordinates[name]?.join(",")).filter(Boolean).join(" ")}
                fill="none" stroke={["#4ec0be", "#7ca8dd", "#bd9ad6"][index % 3]} strokeWidth="3"/>)}
            {stations.value.map(station => {
              const [x,y] = coordinates[station.name];
              return <g key={station.name}>
                <circle cx={x} cy={y} r="4" fill="#f1f9ff"/>
                <text x={x + (x > 560 ? -8 : 8)} y={y + 16} textAnchor={x > 560 ? "end" : "start"}>{station.name}</text>
              </g>;
            })}
          </svg>
          {visible.map(train => {
            const [x, y] = project(train.lat, train.lon);
            return <button key={train.id} className="map-pin" style={{ left: `${x / 7}%`, top: `${y / 3.6}%` }}
              aria-label={`Влак ${train.id}`} aria-pressed={picked === train.id} onClick={() => setPicked(train.id)}>
              <TrainFront size={16} aria-hidden="true"/>
            </button>;
          })}
        </div>
      </section>
      <section className="panel radar-details">
        <h2>{selected ? `Влак ${selected.id}` : "Влакове в движение"}</h2>
        {selected && <div className="train-detail">
          <p>Към {selected.to}</p><p><strong>Следваща гара</strong><br/>{selected.next} · след {selected.eta} мин</p>
          <p>{selected.lat.toFixed(3)}°, {selected.lon.toFixed(3)}°</p>
          <Status tone={selected.delay ? "warning" : "good"}>{selected.delay ? `+${selected.delay} мин` : "Навреме"}</Status>
        </div>}
        {!trains && !error && <Loading/>}
        {!!trains && !visible.length && <p>Няма влакове по избраните филтри.</p>}
        <div className="train-list">{visible.map(train => <button type="button" key={train.id}
          aria-pressed={picked === train.id} className="secondary" onClick={() => setPicked(train.id)}>
          <TrainFront size={17} aria-hidden="true"/>{train.id} · {train.to}
        </button>)}</div>
      </section>
    </div>}
  </>;
}
