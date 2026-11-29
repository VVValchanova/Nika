"use client";

import { useLocale, useRailCopy, useTranslations } from "./locale";

import { MessageCircle, Send, X } from "lucide-react";
import Link from "./locale";
import { usePathname } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { api, message } from "../lib/api";
import { stripLocale, type Locale } from "../lib/locale";
import "../app/assistant/chat.css";

const topics = [
  "Кога има влак от София до Бургас?",
  "Как да покажа QR кода си?",
  "Къде да следя влак на БДЖ?",
];

export function PassengerChat() {
  const t = useTranslations();
  const locale = useLocale();
  const display = useRailCopy();
  const [entries, setEntries] = useState<{ question: string; answer?: string; href?: string; lang?: Locale }[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const history = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLInputElement>(null);

  function showLatest() {
    requestAnimationFrame(() => {
      const log = history.current;
      if (log) log.scrollTop = log.scrollHeight;
    });
  }

  async function ask(text: string, retry = false) {
    const question = text.trim();
    if (!question || pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    setDraft("");
    if (!retry) setEntries(items => [...items, { question }]);
    showLatest();
    try {
      const answer = await api<{ answer: string; href?: string }>("/assistant", "POST", { text: question, locale });
      setEntries(items => [...items.slice(0, -1), { question, ...answer, lang: locale }]);
      showLatest();
    } catch (cause) {
      setError(message(cause));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(draft);
  }

  return <div className="passenger-chat">
    <div ref={history} className="chat-history" role="log" aria-label={t("ui.conversation-with-nika")} tabIndex={0}>
      <p className="chat-answer">{t("ui.hi-i-can-look-up")}</p>
      {entries.map(({ question, answer, href, lang }, index) => <div className="chat-turn" key={index}>
        <p className="chat-question"><span className="chat-author">{t("ui.you")}</span>{question}</p>
        {answer && <p className="chat-answer"><span className="chat-author">Nika</span><span lang={lang}>{answer}</span>
          {href && <Link href={href}>{t("ui.open-211")} {href === "/tickets" ? t("ui.tickets") : href === "/radar" ? t("ui.radar") : href === "/reports" ? t("ui.reports-214") : t("ui.timetable")}</Link>}
        </p>}
      </div>)}
      {busy && <p className="chat-answer" role="status">{t("ui.nika-is-looking-for-an")}</p>}
    </div>
    {!entries.length && <div className="chat-prompts" aria-label={t("ui.suggested-questions")}>
      {topics.map(topic => <button className="secondary" type="button" key={topic} onClick={() => {
        composer.current?.focus();
        void ask(display(topic));
      }}>{display(topic)}</button>)}
    </div>}
    {error && <div className="chat-error" role="alert">
      {display(error)} <button type="button" className="secondary" onClick={() => void ask(entries.at(-1)?.question ?? "", true)}>{t("ui.try-again-217")}</button>
    </div>}
    <form className="chat-composer" onSubmit={submit}>
      <input ref={composer} aria-label={t("ui.question-for-nika")} maxLength={1500} value={draft} onChange={event => setDraft(event.target.value)}
        placeholder={t("ui.type-a-question")}/>
      <button disabled={busy || !draft.trim()} aria-label={t("ui.send")} title={t("ui.send")}><Send size={18} aria-hidden="true"/></button>
    </form>
  </div>;
}

export function ChatLauncher() {
  const t = useTranslations();
  const pathname = stripLocale(usePathname());
  const [openedFrom, setOpenedFrom] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const open = openedFrom === pathname;

  if (pathname === "/assistant" || pathname.startsWith("/scanner")) return null;
  return <aside className="chat-launcher" aria-label={t("ui.travel-help")} onKeyDown={event => {
    if (open && event.key === "Escape") {
      event.stopPropagation();
      setOpenedFrom("");
      trigger.current?.focus();
    }
  }}>
    <section hidden={!open} className="chat-popover" aria-labelledby="chat-popover-title" id="chat-popover">
      <header><h2 id="chat-popover-title">{t("ui.nika-assistant")}</h2>
        <button ref={close} className="secondary" type="button" aria-label={t("ui.close-assistant")} onClick={() => {
          setOpenedFrom("");
          trigger.current?.focus();
        }}><X size={19} aria-hidden="true"/></button>
      </header>
      <PassengerChat/>
    </section>
    <button ref={trigger} className="chat-trigger" type="button" aria-label={t("ui.nika-assistant")} aria-expanded={open} aria-controls="chat-popover"
      onClick={() => {
        setOpenedFrom(open ? "" : pathname);
        if (!open) requestAnimationFrame(() => close.current?.focus());
      }}><MessageCircle size={22} aria-hidden="true"/><span>{t("ui.assistant")}</span></button>
  </aside>;
}
