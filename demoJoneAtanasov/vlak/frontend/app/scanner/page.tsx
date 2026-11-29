"use client";

import { useLocale, useRailCopy, useTranslations } from "../../components/locale";

import { Camera, CheckCircle2, CircleX, ScanLine, WifiOff } from "lucide-react";
import "../tickets-design.css";
import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { api, ApiError, localDate, localTime, message } from "../../lib/api";
import { Heading, Loading, Notice, SignIn } from "../../components/shared";
import { useSession } from "../../components/shell";

type Result = { valid: boolean; confirmed?: boolean; reason?: string; route?: string; used_at?: string };
type Input = { code: string; course: string };

export default function Page() {
  const t = useTranslations();
  const { user, pending } = useSession();
  return <><Heading title={t("ui.ticket-inspection")}>{t("ui.choose-the-service-scan-the")}</Heading>
    {pending ? <Loading/> : !user ? <SignIn next="/scanner"/> :
      user.role === "passenger" ? <Notice>{t("ui.this-screen-is-available-to")}</Notice> : <Scanner/>}
  </>;
}

function Scanner() {
  const t = useTranslations();
  const display = useRailCopy();
  const locale = useLocale();
  const [day, setDay] = useState("");
  const [train, setTrain] = useState("");
  const [code, setCode] = useState("");
  const [result, setResult] = useState<{ input: Input; value: Result }>();
  const [notice, setNotice] = useState<{ text: string; unavailable: boolean }>();
  const [camera, setCamera] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [busy, setBusy] = useState(false);
  const checking = useRef(false);
  const course = `${day || localDate()}/${train.trim()}`;

  const check = useCallback(async (input: Input, confirm = false) => {
    if (checking.current) return;
    setNotice(undefined);
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(input.code)) {
      setResult({ input, value: { valid: false, reason: t("ui.unrecognised-code-format") } });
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
      setNotice({ text: message(error), unavailable });
    } finally {
      setBusy(false);
      checking.current = false;
    }
  }, [t]);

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

  const current = result?.input.code === code.trim() && result?.input.course === course ? result : undefined;

  return <div className="scanner-grid">
    <form className="panel form" onSubmit={submit}>
      <div className="scan-panel-heading"><ScanLine size={21} aria-hidden="true"/><h2>{t("ui.inspection-details")}</h2></div>
      <label>{t("ui.service-date")}<input type="date" value={day} disabled={busy || camera} onChange={event => setDay(event.target.value)}/></label>
      <small>{t("ui.leave-the-date-blank-for")}</small>
      <label>{t("ui.train-number")}<input required value={train} maxLength={80} placeholder="L1f-08:10"
        disabled={busy || camera} onChange={event => setTrain(event.target.value)}/></label>
      <label>{t("ui.ticket-code")}<input value={code} required maxLength={64} autoComplete="off" spellCheck={false}
        disabled={busy} onChange={event => setCode(event.target.value)}/></label>
      <button disabled={busy || !train.trim() || !code.trim()}><ScanLine size={19} aria-hidden="true"/>{busy ? t("ui.checking") : t("ui.check")}</button>
      {notice && <div className="scan-result invalid" role="status">
        <WifiOff aria-hidden="true"/><div>{notice.unavailable && <strong>{t("ui.inspection-unavailable")}</strong>}<p>{display(notice.text)}</p></div>
      </div>}
      {current && <motion.div
        key={current.value.confirmed ? "used" : current.value.valid ? "valid" : "invalid"}
        className={`scan-result ${current.value.valid ? "valid" : "invalid"}`}
        initial={{ opacity: .65 }} animate={{ opacity: 1 }} role="status">
        {current.value.valid ? <CheckCircle2 aria-hidden="true"/> : <CircleX aria-hidden="true"/>}
        <div><strong>{current.value.confirmed ? t("ui.use-confirmed") :
          current.value.valid ? t("ui.valid-ticket") : t("ui.invalid-ticket")}</strong>
          <p>{current.value.reason ? display(current.value.reason) : current.value.route?.split(" → ").map(display).join(" → ")}</p>
          {current.value.used_at && <small>{localTime(current.value.used_at, locale)}</small>}
        </div>
      </motion.div>}
      {current?.value.valid && !current.value.confirmed && <button type="button" className="confirm"
        disabled={busy} onClick={() => { setCamera(false); void check(current.input, true); }}>{t("ui.confirm-use")}</button>}
    </form>
    <section className="panel form scan-camera">
      <div className="scan-panel-heading"><Camera size={21} aria-hidden="true"/><h2>{t("ui.camera")}</h2></div>
      <div className="viewfinder">
        {camera ? <CameraStream onScan={scanned} onError={text => { setCameraError(text); setCamera(false); }}/> :
          <Camera size={45} aria-hidden="true"/>}
        {camera && <div className="scan-frame" aria-hidden="true"/>}
      </div>
      <p>{t("ui.point-the-rear-camera-at")}</p>
      {cameraError && <Notice>{cameraError}</Notice>}
      <button type="button" className="secondary" disabled={busy || !train.trim()} onClick={() => {
        setCameraError("");
        if (!camera && !navigator.mediaDevices?.getUserMedia) {
          setCameraError(t("ui.the-camera-requires-https-and"));
          return;
        }
        setCamera(!camera);
      }}>{camera ? t("ui.stop-camera") : t("ui.start-camera")}</button>
      {!train.trim() && <small>{t("ui.enter-a-train-number-to")}</small>}
    </section>
  </div>;
}

function CameraStream({ onScan, onError }: { onScan: (code: string) => void; onError: (text: string) => void }) {
  const t = useTranslations();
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
        t("ui.the-camera-is-unavailable-allow")
      );
    });
    return () => { closed = true; stop?.(); };
  }, [t]);
  return <video ref={video} autoPlay playsInline muted aria-label={t("ui.camera-feed")}/>;
}
