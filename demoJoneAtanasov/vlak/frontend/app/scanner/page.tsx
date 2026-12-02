"use client";

import { Camera, ScanLine } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { api, ApiError, localDate, localTime, message } from "../../lib/api";
import { Heading, Loading, Notice, SignIn } from "../../components/shared";
import { useSession } from "../../components/shell";
import { ScanVerdict } from "../../components/ui/ScanVerdict";

type Result = { valid: boolean; confirmed?: boolean; already_used?: boolean; reason?: string; route?: string; used_at?: string };
type Input = { code: string; course: string };

export default function Page() {
  const { user, pending } = useSession();
  return <><Heading title="Проверка на билет">Изберете курса, сканирайте QR кода и потвърдете използването.</Heading>
    {pending ? <Loading/> : !user ? <SignIn next="/scanner"/> :
      user.role === "passenger" ? <Notice>Екранът е достъпен за кондуктори и администратори.</Notice> : <Scanner/>}
  </>;
}

function Scanner() {
  const [day, setDay] = useState("");
  const [train, setTrain] = useState("");
  const [code, setCode] = useState("");
  const [result, setResult] = useState<{ input: Input; value: Result }>();
  const [notice, setNotice] = useState<{ input: Input; text: string; unavailable: boolean }>();
  const [camera, setCamera] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [busy, setBusy] = useState(false);
  const checking = useRef(false);
  const outcome = useRef<HTMLDivElement>(null);
  const course = `${day || localDate()}/${train.trim()}`;

  const check = useCallback(async (input: Input, confirm = false) => {
    if (checking.current) return;
    setNotice(undefined);
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(input.code)) {
      setResult({ input, value: { valid: false, reason: "Непознат формат на кода." } });
      return;
    }
    checking.current = true;
    setBusy(true);
    setResult(undefined);
    try {
      const value = await api<Result>(confirm ? "/inspection/use" : "/inspection/check", "POST", input);
      setResult({ input, value });
    } catch (error) {
      const unavailable = error instanceof ApiError && (error.status === 0 || error.status >= 500);
      setNotice({ input, text: message(error), unavailable });
    } finally {
      setBusy(false);
      checking.current = false;
    }
  }, []);

  const scanned = useCallback((token: string) => {
    const value = token.trim();
    setCamera(false);
    setCode(value);
    void check({ code: value, course });
  }, [check, course]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCamera(false);
    void check({ code: code.trim(), course });
  }

  const matches = (input?: Input) => input?.code === code.trim() && input?.course === course;
  const current = matches(result?.input) ? result : undefined;
  const problem = matches(notice?.input) ? notice : undefined;
  const verdict = current?.value;
  const kind = verdict?.confirmed || verdict?.already_used ? "used" : verdict?.valid ? "valid" : "invalid";

  useEffect(() => {
    if (current || problem) outcome.current?.scrollIntoView({ block: "nearest" });
  }, [current, problem]);

  return <div className="scanner-grid">
    <form className="panel form" onSubmit={submit}>
      <div className="scan-panel-heading"><ScanLine size={21} aria-hidden="true"/><h2>Данни за проверката</h2></div>
      <label>Дата на курса<input type="date" value={day} disabled={busy || camera} onChange={event => setDay(event.target.value)}/></label>
      <small>При празна дата се използва днешният ден. За нощен курс изберете датата на тръгване от началната гара.</small>
      <label>Номер на влака<input required value={train} maxLength={80} placeholder="L1f-08:10"
        disabled={busy || camera} onChange={event => setTrain(event.target.value)}/></label>
      <label>Код на билет<input value={code} required maxLength={64} autoComplete="off" spellCheck={false}
        disabled={busy} onChange={event => setCode(event.target.value)}/></label>
      <button disabled={busy || !train.trim() || !code.trim()}><ScanLine size={19} aria-hidden="true"/>{busy ? "Проверка…" : "Провери"}</button>
      {(current || problem) && <div className="scanner-outcome" ref={outcome}>
        {problem && (problem.unavailable
          ? <ScanVerdict kind="unavailable" title="Проверката е недостъпна" instant><p>{problem.text}</p></ScanVerdict>
          : <Notice>{problem.text}</Notice>)}
        {current && <ScanVerdict key={kind} kind={kind} instant
          title={kind === "used" ? "Използван билет" : kind === "valid" ? "Валиден билет" : "Невалиден билет"}>
          {current.value.confirmed && <p>Използването е потвърдено</p>}
          {(current.value.reason || current.value.route) && <p>{current.value.reason || current.value.route}</p>}
          {current.value.used_at && <small>{localTime(current.value.used_at)}</small>}
        </ScanVerdict>}
        {current?.value.valid && !current.value.confirmed && <button type="button"
          disabled={busy} onClick={() => { setCamera(false); void check(current.input, true); }}>Потвърди използване</button>}
      </div>}
    </form>
    <section className="panel form scan-camera">
      <div className="scan-panel-heading"><Camera size={21} aria-hidden="true"/><h2>Камера</h2></div>
      <div className="viewfinder">
        {camera ? <CameraStream onScan={scanned} onError={text => { setCameraError(text); setCamera(false); }}/> :
          <Camera size={45} aria-hidden="true"/>}
        {camera && <div className="scan-frame" aria-hidden="true"/>}
      </div>
      <p>Насочете задната камера към целия QR код на билета.</p>
      {cameraError && <Notice>{cameraError}</Notice>}
      <button type="button" className="secondary" disabled={busy || !train.trim()} onClick={() => {
        setCameraError("");
        if (!camera && !navigator.mediaDevices?.getUserMedia) {
          setCameraError("Камерата изисква HTTPS и съвместим браузър. Въведете кода ръчно.");
          return;
        }
        setCamera(!camera);
      }}>{camera ? "Спри камерата" : "Включи камерата"}</button>
      {!train.trim() && <small>Въведете номер на влака, за да включите камерата.</small>}
    </section>
  </div>;
}

function CameraStream({ onScan, onError }: { onScan: (code: string) => void; onError: (text: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const callbacks = useRef({ onScan, onError });
  useEffect(() => { callbacks.current = { onScan, onError }; }, [onScan, onError]);
  useEffect(() => {
    let closed = false;
    let stop: (() => void) | undefined;
    const element = video.current;
    if (!element) return;
    import("@zxing/browser").then(async ({ BrowserQRCodeReader }) => {
      if (closed) return;
      const reader = new BrowserQRCodeReader();
      const controls = await reader.decodeFromConstraints(
        { audio: false, video: { facingMode: { ideal: "environment" } } }, element,
        (result, _error, controller) => {
          if (result && !closed) {
            closed = true;
            controller.stop();
            callbacks.current.onScan(result.getText());
          }
        },
      );
      if (closed) controls.stop();
      else stop = () => controls.stop();
    }).catch(() => {
      if (!closed) callbacks.current.onError(
        "Камерата е недостъпна. Разрешете достъпа в настройките на сайта и опитайте пак или въведете кода ръчно."
      );
    });
    return () => { closed = true; stop?.(); };
  }, []);
  return <video ref={video} autoPlay playsInline muted aria-label="Изображение от камерата"/>;
}
