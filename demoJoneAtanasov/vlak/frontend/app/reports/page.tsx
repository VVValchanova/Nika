"use client";

import { useLocale, useRailCopy, useTranslations } from "../../components/locale";

import { useState, type FormEvent } from "react";
import { api, localTime, message } from "../../lib/api";
import { reportStatuses, type Report, type Station } from "../../lib/types";
import { Heading, Loading, Notice, SignIn, Status, useResource } from "../../components/shared";
import { useSession } from "../../components/shell";

export default function Page() {
  const t = useTranslations();
  const { user, pending } = useSession();
  return <><Heading title={t("ui.reports")}>{t("ui.submit-a-report-and-follow")}</Heading>
    {pending ? <Loading/> : !user ? <SignIn next="/reports"/> : <Reports/>}
  </>;
}

function Reports() {
  const t = useTranslations();
  const display = useRailCopy();
  const locale = useLocale();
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
      <label>{t("ui.category")}<select name="category">{["Закъснение", "Гара", "Билет", "Друго"].map(value => <option key={value} value={value}>{display(value)}</option>)}</select></label>
      <label>{t("ui.description")}<textarea name="description" rows={5} minLength={10} maxLength={4000} required/></label>
      <div className="fields">
        <label>{t("ui.train-number-optional")}<input name="train" maxLength={100}/></label>
        <label>{t("ui.station-optional")}<select name="station"><option value="">{t("ui.choose-a-station")}</option>
          {stations.value?.map(station => <option key={station.name} value={station.name}>{display(station.name)}</option>)}</select></label>
      </div>
      {stations.error && <Notice>{stations.error}</Notice>}
      {error && <Notice>{error}</Notice>}
      <button disabled={busy}>{busy ? t("ui.sending") : t("ui.submit-report")}</button>
      {reference && <p className="success-banner" role="status">{t("ui.report-received-reference")} <strong>{reference}</strong></p>}
    </form>
    <h2>{t("ui.my-reports")}</h2>
    {reports.error ? <Notice>{reports.error}</Notice> : !reports.value ? <Loading/> :
      reports.value.length === 0 ? <p>{t("ui.you-have-no-reports-yet")}</p> :
      reports.value.map(item => <article className="panel prose" key={item.reference}>
        <div className="result-meta"><Status>{t(reportStatuses[item.status])}</Status><span>{item.reference}</span></div>
        <h3>{display(item.category)}</h3><p>{item.description}</p><small>{localTime(item.created_at, locale)}</small>
      </article>)}
  </>;
}
