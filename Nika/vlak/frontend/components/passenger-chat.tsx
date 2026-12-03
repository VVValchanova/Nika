"use client";

import { MessageCircle, Send, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, message } from "../lib/api";

const topics = [
  "Кога има влак от София до Бургас?",
  "Как да покажа QR кода си?",
  "Къде да следя влак на БДЖ?",
];

export function PassengerChat() {
  const [entries, setEntries] = useState<{ question: string; answer?: string; href?: string }[]>([]);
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
      const answer = await api<{ answer: string; href?: string }>("/assistant", "POST", { text: question });
      setEntries(items => [...items.slice(0, -1), { question, ...answer }]);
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
    <div ref={history} className="chat-history" role="log" aria-label="Разговор с Nika" tabIndex={0}>
      <p className="chat-answer">Здравей! Мога да потърся демо курс или да помогна с билет, QR код и проследяване на влак.</p>
      {entries.map(({ question, answer, href }, index) => <div className="chat-turn" key={index}>
        <p className="chat-question"><span className="chat-author">Вие</span>{question}</p>
        {answer && <p className="chat-answer"><span className="chat-author">Nika</span>{answer}
          {href && <Link href={href}>Отвори {href === "/tickets" ? "билетите" : href === "/radar" ? "радара" : href === "/reports" ? "сигналите" : "разписанието"}</Link>}
        </p>}
      </div>)}
      {busy && <p className="chat-answer" role="status">Nika търси отговор…</p>}
    </div>
    {!entries.length && <div className="chat-prompts" aria-label="Примерни въпроси">
      {topics.map(topic => <button className="secondary" type="button" key={topic} onClick={() => {
        composer.current?.focus();
        void ask(topic);
      }}>{topic}</button>)}
    </div>}
    {error && <div className="chat-error" role="alert">
      {error} <button type="button" className="secondary" onClick={() => void ask(entries.at(-1)?.question ?? "", true)}>Опитай пак</button>
    </div>}
    <form className="chat-composer" onSubmit={submit}>
      <input ref={composer} aria-label="Въпрос към Nika" maxLength={1500} value={draft} onChange={event => setDraft(event.target.value)}
        placeholder="Напиши въпрос…"/>
      <button disabled={busy || !draft.trim()} aria-label="Изпрати" title="Изпрати"><Send size={18} aria-hidden="true"/></button>
    </form>
  </div>;
}

export function ChatLauncher() {
  const pathname = usePathname();
  const [openedFrom, setOpenedFrom] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const open = openedFrom === pathname;

  // Other parts of the page (the home „Помощник“ section) can open the assistant with this event.
  useEffect(() => {
    const show = () => { setOpenedFrom(pathname); requestAnimationFrame(() => close.current?.focus()); };
    window.addEventListener("nika:assistant", show);
    return () => window.removeEventListener("nika:assistant", show);
  }, [pathname]);

  if (pathname === "/assistant" || pathname.startsWith("/scanner")) return null;
  return <aside className="chat-launcher" aria-label="Помощ при пътуване" onKeyDown={event => {
    if (open && event.key === "Escape") {
      event.stopPropagation();
      setOpenedFrom("");
      trigger.current?.focus();
    }
  }}>
    <section hidden={!open} className="chat-popover" aria-labelledby="chat-popover-title" id="chat-popover">
      <header><h2 id="chat-popover-title">Помощник Nika</h2>
        <button ref={close} className="secondary" type="button" aria-label="Затвори помощника" onClick={() => {
          setOpenedFrom("");
          trigger.current?.focus();
        }}><X size={19} aria-hidden="true"/></button>
      </header>
      <PassengerChat/>
    </section>
    <button ref={trigger} className="chat-trigger" type="button" aria-label="Помощник Nika" aria-expanded={open} aria-controls="chat-popover"
      onClick={() => {
        setOpenedFrom(open ? "" : pathname);
        if (!open) requestAnimationFrame(() => close.current?.focus());
      }}><MessageCircle size={22} aria-hidden="true"/><span>Помощник</span></button>
  </aside>;
}
