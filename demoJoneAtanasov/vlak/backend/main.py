import os, sqlite3, random, string, datetime as dt
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import httpx

app = FastAPI(title="Влак+ API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
DB = os.path.join(os.path.dirname(__file__), "vlak.db")

def db():
    c = sqlite3.connect(DB); c.row_factory = sqlite3.Row; return c

with db() as c:
    c.execute("""CREATE TABLE IF NOT EXISTS tickets(
        code TEXT PRIMARY KEY, owner TEXT, name TEXT, line TEXT, dir TEXT, dep TEXT,
        a TEXT, b TEXT, date TEXT, klass INTEGER, seat TEXT, price REAL, status TEXT DEFAULT 'valid')""")

ST = {  # lat, lon
 "София": (42.70, 23.32), "Пловдив": (42.14, 24.75), "Стара Загора": (42.43, 25.64),
 "Сливен": (42.68, 26.32), "Бургас": (42.50, 27.47), "Плевен": (43.42, 24.62),
 "Горна Оряховица": (43.12, 25.70), "Варна": (43.20, 27.92), "Русе": (43.85, 25.95)}
LINES = {
 "L1": {"stops": [("София",0),("Пловдив",120),("Стара Загора",210),("Сливен",285),("Бургас",360)],
        "deps": ["05:10","08:10","11:10","14:10","17:10","20:10"]},
 "L2": {"stops": [("София",0),("Плевен",140),("Горна Оряховица",250),("Варна",400)],
        "deps": ["05:40","09:40","13:40","17:40","21:40"]},
 "L3": {"stops": [("София",0),("Плевен",140),("Русе",300)],
        "deps": ["06:30","12:30","18:30"]},
}

def hm(s): h, m = s.split(":"); return int(h)*60+int(m)
def fmt(m): m %= 1440; return f"{m//60:02d}:{m%60:02d}"
def stops(line, d):
    s = LINES[line]["stops"]; t = s[-1][1]
    return s if d == "f" else [(n, t-m) for n, m in reversed(s)]

def trips(a, b):
    out = []
    for lid, L in LINES.items():
        for d in "fr":
            s = stops(lid, d); names = [n for n, _ in s]
            if a in names and b in names and names.index(a) < names.index(b):
                ma, mb = dict(s)[a], dict(s)[b]
                for dep in L["deps"]:
                    st = hm(dep)
                    out.append({"id": f"{lid}{d}-{dep}", "line": lid, "dir": d, "dep": dep,
                        "from": a, "to": b, "leave": fmt(st+ma), "arrive": fmt(st+mb),
                        "minutes": mb-ma, "price2": round(3+(mb-ma)*0.045, 2),
                        "price1": round((3+(mb-ma)*0.045)*1.4, 2),
                        "via": [n for n in names[names.index(a):names.index(b)+1]]})
    return sorted(out, key=lambda t: t["leave"])

@app.get("/api/stations")
def stations(): return [{"name": n, "lat": v[0], "lon": v[1]} for n, v in ST.items()]

@app.get("/api/lines")
def lines():
    return [{"id": k, "stops": [n for n, _ in v["stops"]]} for k, v in LINES.items()]

@app.get("/api/trips")
def search(a: str, b: str):
    r = trips(a, b)
    if not r: raise HTTPException(404, "Няма директен влак по този маршрут")
    return r

@app.get("/api/live")
def live():
    now = dt.datetime.now(); nm = now.hour*60+now.minute; res = []
    for lid, L in LINES.items():
        for d in "fr":
            s = stops(lid, d); total = s[-1][1]
            for dep in L["deps"]:
                for shift in (0, 1440):
                    el = nm + shift - hm(dep)
                    if 0 <= el <= total:
                        for i in range(len(s)-1):
                            (n1, m1), (n2, m2) = s[i], s[i+1]
                            if m1 <= el <= m2:
                                f = (el-m1)/(m2-m1); p1, p2 = ST[n1], ST[n2]
                                res.append({"id": f"{lid}{d}-{dep}", "line": lid, "to": s[-1][0],
                                  "lat": p1[0]+(p2[0]-p1[0])*f, "lon": p1[1]+(p2[1]-p1[1])*f,
                                  "next": n2, "eta": m2-el, "delay": sum(map(ord, lid+d+dep)) % 9 if (sum(map(ord, dep)) % 3 == 0) else 0,
                                  "speed": 95 + (el*7) % 30})
                                break
    return res

class Buy(BaseModel):
    owner: str; name: str; trip_id: str; a: str; b: str; date: str; klass: int = 2

@app.post("/api/tickets")
def buy(x: Buy):
    t = next((t for t in trips(x.a, x.b) if t["id"] == x.trip_id), None)
    if not t: raise HTTPException(400, "Невалиден влак")
    code = "VP" + "".join(random.choices(string.ascii_uppercase + string.digits, k=6))
    seat = f"{random.randint(1,9)}{random.choice('ABCD')}-{random.randint(1,60)}"
    price = t["price1"] if x.klass == 1 else t["price2"]
    with db() as c:
        c.execute("INSERT INTO tickets VALUES(?,?,?,?,?,?,?,?,?,?,?,?,'valid')",
          (code, x.owner, x.name, t["line"], t["dir"], t["dep"], x.a, x.b, x.date, x.klass, seat, price))
    return {"code": code, "seat": seat, "price": price, **t, "date": x.date, "name": x.name, "klass": x.klass}

@app.get("/api/tickets")
def my(owner: str):
    with db() as c:
        rows = c.execute("SELECT * FROM tickets WHERE owner=? ORDER BY date DESC", (owner,)).fetchall()
    out = []
    for r in rows:
        t = next((t for t in trips(r["a"], r["b"]) if t["id"] == f'{r["line"]}{r["dir"]}-{r["dep"]}'), {})
        out.append({**dict(r), "leave": t.get("leave"), "arrive": t.get("arrive")})
    return out

@app.delete("/api/tickets/{code}")
def refund(code: str):
    with db() as c: c.execute("UPDATE tickets SET status='refunded' WHERE code=?", (code,))
    return {"ok": True}

class Ask(BaseModel):
    text: str

@app.post("/api/assistant")
async def assistant(q: Ask):
    ctx = "Линии: " + "; ".join(f"{k}: " + " - ".join(n for n, _ in v["stops"]) + " (тръгва " + ", ".join(v["deps"]) + ")" for k, v in LINES.items())
    key = os.getenv("ANTHROPIC_API_KEY")
    if key:
        try:
            async with httpx.AsyncClient(timeout=30) as h:
                r = await h.post("https://api.anthropic.com/v1/messages",
                  headers={"x-api-key": key, "anthropic-version": "2023-06-01"},
                  json={"model": os.getenv("CLAUDE_MODEL", "claude-sonnet-4-6"), "max_tokens": 500,
                        "system": "Ти си помощник на приложението Влак+. Отговаряй кратко на български за влакове, билети и пътуване. Данни: " + ctx,
                        "messages": [{"role": "user", "content": q.text}]})
            return {"answer": r.json()["content"][0]["text"]}
        except Exception:
            pass
    found = [n for n in ST if n.lower() in q.text.lower()]
    if len(found) >= 2:
        f = sorted(found, key=q.text.lower().find); r = trips(f[0], f[1])
        if r:
            n = dt.datetime.now().strftime("%H:%M"); nxt = next((t for t in r if t["leave"] >= n), r[0])
            return {"answer": f"Следващият влак {f[0]} → {f[1]} тръгва в {nxt['leave']} и пристига в {nxt['arrive']}. Билет от {nxt['price2']} лв."}
    if "закъсн" in q.text.lower(): return {"answer": "Виж раздел „На живо“ – там е закъснението на всеки влак."}
    if "връщ" in q.text.lower() or "отказ" in q.text.lower(): return {"answer": "Билет се връща от раздел „Билети“ с едно натискане."}
    return {"answer": "Попитай ме например: „Кога тръгва влак от София за Бургас?“. За по-умни отговори задай ANTHROPIC_API_KEY."}
