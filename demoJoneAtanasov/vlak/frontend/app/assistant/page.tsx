"use client";

import { useState, type FormEvent } from "react";
import { Heading, Notice } from "../../components/shared";
import { api, message } from "../../lib/api";

export default function Page() {
  const [messages, setMessages] = useState<{ question: string; answer: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const question = String(new FormData(form).get("question")).trim();
    if (!question) return;
    setBusy(true);
    setError("");
    try {
      const { answer } = await api<{ answer: string }>("/assistant", "POST", { text: question });
      setMessages(items => [...items, { question, answer }]);
      form.reset();
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy(false);
    }
  }
  return <><Heading title="Помощник">Задайте въпрос за демонстрационните разписания и билети.</Heading>
    <div aria-live="polite">{messages.map(({ question, answer }, index) =>
      <article className="panel prose" key={index}><h2>{question}</h2><p>{answer}</p></article>
    )}</div>
    <form className="panel form" onSubmit={submit}>
      <label>Въпрос<input name="question" maxLength={1500} required placeholder="Кога има влак от София до Бургас?"/></label>
      {error && <Notice>{error}</Notice>}
      <button disabled={busy}>{busy ? "Изчакване…" : "Изпрати"}</button>
    </form>
  </>;
}
