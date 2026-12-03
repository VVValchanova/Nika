"use client";

import { useState, type FormEvent } from "react";
import { api, localTime, message } from "../../lib/api";
import { reportStatuses, type Report, type Station } from "../../lib/types";
import { Heading, Loading, Notice, SignIn, Status, useResource } from "../../components/shared";
import { useSession } from "../../components/shell";

export default function Page() {
  const { user, pending } = useSession();
  return <><Heading title="Сигнали">Подайте сигнал и следете обработката му.</Heading>
    {pending ? <Loading/> : !user ? <SignIn next="/reports"/> : <Reports/>}
  </>;
}

function Reports() {
  const [revision, setRevision] = useState(0);
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const reports = useResource<Report[]>("/reports", revision);
  const stations = useResource<Station[]>("/stations");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setReference("");
    setError("");
    setBusy(true);
    try {
      const result = await api<Report>("/reports", "POST", {
        category: values.get("category"), description: values.get("description"),
        train: String(values.get("train") || "").trim() || null, station: values.get("station") || null,
      });
      setReference(result.reference);
      setRevision(value => value + 1);
      form.reset();
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <form className="panel form" onSubmit={submit}>
      <label>Категория<select name="category">{["Закъснение", "Гара", "Билет", "Друго"].map(value => <option key={value}>{value}</option>)}</select></label>
      <label>Описание<textarea name="description" rows={5} minLength={10} maxLength={4000} required/></label>
      <div className="fields">
        <label>Номер на влака (по избор)<input name="train" maxLength={100}/></label>
        <label>Гара (по избор)<select name="station"><option value="">Изберете гара</option>
          {stations.value?.map(station => <option key={station.name}>{station.name}</option>)}</select></label>
      </div>
      {stations.error && <Notice>{stations.error}</Notice>}
      {error && <Notice>{error}</Notice>}
      <button disabled={busy}>{busy ? "Изпращане…" : "Подай сигнал"}</button>
      {reference && <p className="success-banner" role="status">Сигналът е получен. Номер <strong>{reference}</strong></p>}
    </form>
    <h2>Моите сигнали</h2>
    {reports.error ? <Notice>{reports.error}</Notice> : !reports.value ? <Loading/> :
      reports.value.length === 0 ? <p>Все още нямате сигнали.</p> :
      reports.value.map(item => <article className="panel prose" key={item.reference}>
        <div className="result-meta"><Status>{reportStatuses[item.status]}</Status><span>{item.reference}</span></div>
        <h3>{item.category}</h3><p>{item.description}</p><small>{localTime(item.created_at)}</small>
      </article>)}
  </>;
}
