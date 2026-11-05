"use client";
import { useEffect, useState } from "react";
const API = process.env.NEXT_PUBLIC_API || "http://localhost:8000";
const j = (u, o) => fetch(API + u, o).then(async r => { if (!r.ok) throw new Error((await r.json()).detail || "Грешка"); return r.json(); });
const proj = (lat, lon) => [20 + (lon - 22.8) / 5.6 * 320, 20 + (43.95 - lat) / 2.1 * 200];

export default function App() {
  const [tab, setTab] = useState("trip");
  const [owner, setOwner] = useState("");
  useEffect(() => { let o = localStorage.getItem("owner"); if (!o) { o = crypto.randomUUID(); localStorage.setItem("owner", o); } setOwner(o); }, []);
  return (<main>
    {tab === "trip" && <Trip owner={owner} done={() => setTab("tickets")} />}
    {tab === "live" && <Live />}
    {tab === "tickets" && <Tickets owner={owner} />}
    {tab === "ai" && <Assistant />}
    {tab === "news" && <News />}
    <nav>
      {[["trip","Пътуване"],
      ["live","На живо"],
      ["tickets","Билети"],
      ["ai","Помощник"],
      ["news", "Новини"]].map(([k,l]) =>
      <button 
        key={k} 
        className={tab===k?"on":""} 
        onClick={() => setTab(k)}>{l}</button>)}
      </nav>
  </main>);
}

function Trip({ owner, done }) {
  const [st, setSt] = useState([]); const [a, setA] = useState("София"); const [b, setB] = useState("Бургас");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [res, setRes] = useState(null); const [err, setErr] = useState(""); const [sel, setSel] = useState(null);
  const [name, setName] = useState(""); const [klass, setKlass] = useState(2);
  useEffect(() => { j("/api/stations").then(s => setSt(s.map(x => x.name))).catch(() => setErr("Няма връзка със сървъра. Стартирай backend-а.")); }, []);
  const search = () => { setErr(""); setSel(null); j(`/api/trips?a=${a}&b=${b}`).then(setRes).catch(e => { setRes(null); setErr(e.message); }); };
  const buy = () => j("/api/tickets", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ owner, name, trip_id: sel.id, a, b, date, klass }) }).then(done).catch(e => setErr(e.message));
  const opts = st.map(s => <option key={s}>{s}</option>);
  return (<>
    <h1>Накъде<br />днес?</h1><p className="sub">Директни влакове, цена и билет за секунди.</p>
    <div className="stub">
      <label htmlFor="a">От</label><select id="a" value={a} onChange={e => setA(e.target.value)}>{opts}</select>
      <button className="swap" aria-label="Размени" onClick={() => { setA(b); setB(a); }}>⇅</button>
      <label htmlFor="b">До</label><select id="b" value={b} onChange={e => setB(e.target.value)}>{opts}</select>
      <label htmlFor="d">Дата</label><input id="d" type="date" value={date} onChange={e => setDate(e.target.value)} />
      <button className="btn" onClick={search}>Покажи влакове</button>
      {err && <p role="alert" style={{ color: "var(--bad)", marginTop: 10 }}>{err}</p>}
    </div>
    {res && res.map(t => (<div key={t.id}>
      <div className="stub perf" onClick={() => setSel(t)} style={{ cursor: "pointer", outline: sel?.id === t.id ? "3px solid var(--cobalt)" : "none" }}>
        <div className="row"><span className="time">{t.leave}</span><span className="chip">{t.line}</span><span className="time">{t.arrive}</span></div>
        <div className="track" /><div className="dim">{Math.floor(t.minutes / 60)} ч {t.minutes % 60} мин · през {t.via.slice(1, -1).join(", ") || "директно"}</div>
      </div>
      <div className="stub tear row"><span className="dim">2 клас</span><b>{t.price2.toFixed(2)} лв</b><span className="dim">1 клас</span><b>{t.price1.toFixed(2)} лв</b></div>
    </div>))}
    {sel && <div className="stub"><h2 style={{ marginTop: 0 }}>Купи билет за {sel.leave}</h2>
      <label htmlFor="n">Име на пътника</label><input id="n" value={name} onChange={e => setName(e.target.value)} placeholder="Иван Иванов" />
      <div className="pick">{[2, 1].map(k => <button key={k} className={klass === k ? "on" : ""} onClick={() => setKlass(k)}>{k} клас</button>)}</div>
      <button className="btn amber" disabled={!name} onClick={buy}>Плати {(klass === 1 ? sel.price1 : sel.price2).toFixed(2)} лв</button></div>}
  </>);
}

function Live() {
  const [st, setSt] = useState([]); const [tr, setTr] = useState([]); const [ln, setLn] = useState([]); const [pick, setPick] = useState(null);
  useEffect(() => { j("/api/stations").then(setSt); j("/api/lines").then(setLn); }, []);
  useEffect(() => { const f = () => j("/api/live").then(setTr).catch(() => {}); f(); const i = setInterval(f, 5000); return () => clearInterval(i); }, []);
  const S = Object.fromEntries(st.map(s => [s.name, proj(s.lat, s.lon)]));
  const t = tr.find(x => x.id === pick);
  return (<>
    <h1>Влаковете<br />сега</h1><p className="sub">{tr.length} в движение · обновява се на 5 сек.</p>
    <div className="map"><svg viewBox="0 0 360 240" width="100%" role="img" aria-label="Карта на влаковете">
      {ln.map(l => <polyline key={l.id} fill="none" stroke="#3a4080" strokeWidth="3" points={l.stops.filter(n => S[n]).map(n => S[n].join(",")).join(" ")} />)}
      {st.map(s => { const [x, y] = S[s.name]; return <g key={s.name}><circle cx={x} cy={y} r="5" fill="#fff" /><text x={x + 8} y={y + 4} fontSize="10" fill="#c7cbda" fontFamily="Manrope" fontWeight="700">{s.name}</text></g>; })}
      {tr.map(x => { const [px, py] = proj(x.lat, x.lon); return <g key={x.id} onClick={() => setPick(x.id)} style={{ cursor: "pointer" }}>
        <circle className="pulse" cx={px} cy={py} r="5" fill="#FFB400" /><circle cx={px} cy={py} r="6" fill="#FFB400" stroke="#121633" strokeWidth="2" /></g>; })}
    </svg></div>
    {t ? <div className="stub" style={{ marginTop: 14 }}><div className="row"><b>Влак {t.id.split("-")[0]} към {t.to}</b>
      <span className={"chip " + (t.delay ? "late" : "ok")}>{t.delay ? `+${t.delay} мин` : "навреме"}</span></div>
      <p className="dim" style={{ marginTop: 8 }}>Следваща спирка: {t.next} след {t.eta} мин · {t.speed} км/ч</p></div>
      : <p className="dim" style={{ marginTop: 14 }}>Натисни жълта точка за подробности.</p>}
  </>);
}

function Tickets({ owner }) {
  const [list, setList] = useState(null);
  const load = () => owner && j(`/api/tickets?owner=${owner}`).then(setList).catch(() => setList([]));
  useEffect(() => { load(); }, [owner]);
  return (<>
    <h1>Моите<br />билети</h1>
    {list?.length === 0 && <p className="sub">Още нямаш билети. Намери влак от раздел „Пътуване“.</p>}
    {list?.map(t => (<div key={t.code}>
      <div className="stub perf"><div className="row"><div><div className="time">{t.a} → {t.b}</div>
        <p className="dim">{t.date} · {t.leave}–{t.arrive} · {t.klass} клас</p></div>
        <span className={"chip " + (t.status === "valid" ? "ok" : "late")}>{t.status === "valid" ? "валиден" : "върнат"}</span></div></div>
      <div className="stub tear"><div className="row"><div><b>{t.name}</b><p className="dim">Място {t.seat} · {t.price.toFixed(2)} лв</p><p className="dim">{t.code}</p></div>
        <div className="qr" aria-label="QR код" /></div>
        {t.status === "valid" && <button className="btn ghost" onClick={() => j(`/api/tickets/${t.code}`, { method: "DELETE" }).then(load)}>Върни билета</button>}</div>
    </div>))}
  </>);
}

function Assistant() {
  const [m, setM] = useState([{ r: "ai", t: "Здравей! Питай ме за влакове, цени или билети." }]); const [q, setQ] = useState(""); const [busy, setBusy] = useState(false);
  const send = async (text) => { if (!text.trim()) return; setM(x => [...x, { r: "me", t: text }]); setQ(""); setBusy(true);
    try { const r = await j("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) }); setM(x => [...x, { r: "ai", t: r.answer }]); }
    catch { setM(x => [...x, { r: "ai", t: "Няма връзка със сървъра." }]); } setBusy(false); };
  return (<>
    <h1>Попитай<br />Влак+</h1>
    <div className="chat">{m.map((x, i) => <div key={i} className={"msg " + x.r}>{x.t}</div>)}{busy && <div className="msg ai">…</div>}</div>
    <div className="pick" style={{ flexWrap: "wrap" }}>{["Влак от София за Варна", "Има ли закъснения?", "Как връщам билет?"].map(s => <button key={s} onClick={() => send(s)}>{s}</button>)}</div>
    <input style={{ marginTop: 12 }} value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === "Enter" && send(q)} placeholder="Напиши въпрос…" aria-label="Въпрос" />
    <button className="btn" onClick={() => send(q)}>Изпрати</button>
  </>);
}

function News() {
  return (<>
    <h1>Новини</h1>
    <div className="news">
      {
        [{title: "Организация на влаковете по време на Евровизия",
          subtitle: "Прочетете за промяната на разписанията и някои от линиите"
        },
      {title: "Тестово заглавие нз какво да напиша честно",
        subtitle: "На подзаглавието пък още повече"
      }].map(el => 
        <div className="article" key={el}>
          <h2>{el.title}</h2>
          <h3>{el.subtitle}</h3>
        </div>
      )}
    </div>
  </>)
}
