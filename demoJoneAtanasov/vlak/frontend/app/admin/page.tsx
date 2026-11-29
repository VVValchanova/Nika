"use client";

import { useRailCopy, useTranslations } from "../../components/locale";

import { useState, type FormEvent, type ReactNode } from "react";
import { api, localDate, message } from "../../lib/api";
import { reportStatuses, type Article, type Report, type Schedule } from "../../lib/types";
import { Heading, Loading, Notice, SignIn, Status, useResource } from "../../components/shared";
import { useSession } from "../../components/shell";

export default function Page() {
  const t = useTranslations();
  const { user, pending } = useSession();
  return <><Heading title={t("ui.administration")}>{t("ui.timetables-articles-and-passenger-reports")}</Heading>
    {pending ? <Loading/> : !user ? <SignIn next="/admin"/> :
      user.role !== "admin" ? <Notice>{t("ui.available-to-administrators")}</Notice> : <Desk/>}
  </>;
}

const tabs = ["Сигнали", "Разписания", "Новини"] as const;

function Desk() {
  const t = useTranslations();
  const display = useRailCopy();
  const [tab, setTab] = useState<typeof tabs[number]>("Сигнали");
  return <>
    <div className="filters" aria-label={t("ui.administration-sections")}>
      {tabs.map(value => <button type="button" className="secondary" aria-pressed={tab === value}
        key={value} onClick={() => setTab(value)}>{display(value)}</button>)}
    </div>
    {tab === "Сигнали" ? <AdminReports/> : tab === "Разписания" ? <Schedules/> : <Articles/>}
  </>;
}

function Editor({ children, save }: {
  children: ReactNode; save: (data: FormData) => Promise<void>;
}) {
  const t = useTranslations();
  const [feedback, setFeedback] = useState<{ text: string; success: boolean }>();
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setFeedback(undefined);
    setBusy(true);
    try {
      await save(fields);
      setFeedback({ text: t("ui.changes-saved"), success: true });
    } catch (error) {
      setFeedback({ text: message(error), success: false });
    } finally {
      setBusy(false);
    }
  }
  return <form className="panel form" onSubmit={submit}>{children}
    {feedback && (feedback.success ? <p className="success-banner" role="status">{feedback.text}</p> :
      <Notice>{feedback.text}</Notice>)}
    <button disabled={busy}>{busy ? t("ui.saving") : t("ui.save")}</button>
  </form>;
}

function AdminReports() {
  const t = useTranslations();
  const display = useRailCopy();
  const [revision, setRevision] = useState(0);
  const reports = useResource<Report[]>("/admin/reports", revision);
  if (reports.error) return <Notice>{reports.error}</Notice>;
  if (!reports.value) return <Loading/>;
  return reports.value.length ? reports.value.map(item =>
    <Editor key={item.reference} save={async data => {
      await api("/admin/reports/" + item.reference, "PATCH", { status: data.get("status") });
      setRevision(value => value + 1);
    }}>
      <div className="result-meta"><Status>{display(item.category)}</Status><strong>{item.reference}</strong></div>
      <p>{item.description}</p>
      {(item.station || item.train) && <p>{[item.station, item.train].filter(Boolean).join(" · ")}</p>}
      <label>{t("ui.status")}<select name="status" defaultValue={item.status}>{Object.entries(reportStatuses).map(
        ([value, text]) => <option key={value} value={value}>{t(text)}</option>
      )}</select></label>
    </Editor>) : <p>{t("ui.no-reports-yet")}</p>;
}

function Schedules() {
  const t = useTranslations();
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState("");
  const schedules = useResource<Schedule[]>("/admin/schedules", revision);
  const item = schedules.value?.find(schedule => schedule.id === selected);
  if (schedules.error) return <Notice>{schedules.error}</Notice>;
  if (!schedules.value) return <Loading/>;
  return <>
    <label className="admin-selection">{t("ui.line")}<select value={selected} onChange={event => setSelected(event.target.value)}>
      <option value="">{t("ui.new-line")}</option>{schedules.value.map(schedule => <option key={schedule.id}>{schedule.id}</option>)}
    </select></label>
    <Editor key={selected} save={async data => {
      const id = String(data.get("id")).trim().toUpperCase();
      const stops = String(data.get("stops")).split("\n").filter(line => line.trim()).map(line => {
        const [name, minutes, rest] = line.split("|");
        if (!name?.trim() || !minutes?.trim() || rest !== undefined) throw new Error(t("ui.enter-each-station-as-name"));
        return [name.trim(), Number(minutes.trim())];
      });
      await api("/admin/schedules/" + encodeURIComponent(id), "PUT", {
        stops, departures: String(data.get("departures")).trim().split(/[\s,]+/),
        delay: Number(data.get("delay")), enabled: data.get("enabled") === "on",
      });
      setSelected(id);
      setRevision(value => value + 1);
    }}>
      <label>{t("ui.line-code")}<input name="id" defaultValue={item?.id} pattern="[A-Za-z][A-Za-z0-9]{0,15}" required readOnly={!!item}/></label>
      <label>{t("ui.stations-and-minutes")}<textarea name="stops" rows={6} required
        placeholder={"София | 0\nПловдив | 120"} defaultValue={item?.stops.map(stop => stop.join(" | ")).join("\n")}/></label>
      <small>{t("ui.enter-each-station-on-its")}</small>
      <label>{t("ui.departure-times")}<input name="departures" placeholder="08:10, 12:30" defaultValue={item?.departures.join(", ")} required/></label>
      <label>{t("ui.demo-delay-in-minutes")}<input type="number" name="delay" min={0} max={180} defaultValue={item?.delay ?? 0}/></label>
      <label className="checkbox"><input type="checkbox" name="enabled" defaultChecked={item?.enabled ?? true}/> {t("ui.the-line-is-active")}</label>
    </Editor>
  </>;
}

function Articles() {
  const t = useTranslations();
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState("");
  const articles = useResource<Article[]>("/news", revision);
  const item = articles.value?.find(article => article.slug === selected);
  if (articles.error) return <Notice>{articles.error}</Notice>;
  if (!articles.value) return <Loading/>;
  return <>
    <label className="admin-selection">{t("ui.article")}<select value={selected} onChange={event => setSelected(event.target.value)}>
      <option value="">{t("ui.new-article")}</option>{articles.value.map(article => <option key={article.slug} value={article.slug}>{article.title}</option>)}
    </select></label>
    <Editor key={selected} save={async data => {
      const values = Object.fromEntries(data);
      const slug = String(values.slug);
      await api("/admin/news/" + encodeURIComponent(slug), "PUT", values);
      setSelected(slug);
      setRevision(value => value + 1);
    }}>
      <label>{t("ui.article-slug")}<input name="slug" pattern="[a-z0-9\-]{1,100}" required readOnly={!!item} defaultValue={item?.slug}/></label>
      <label>{t("ui.title")}<input name="title" maxLength={180} defaultValue={item?.title} required/></label>
      <label>{t("ui.category")}<input name="category" maxLength={60} defaultValue={item?.category} required/></label>
      <label>{t("ui.date")}<input name="published" type="date" defaultValue={item?.published ?? localDate()} required/></label>
      <label>{t("ui.summary")}<textarea name="summary" rows={2} maxLength={400} defaultValue={item?.summary} required/></label>
      <label>{t("ui.text")}<textarea name="body" rows={7} maxLength={12000} defaultValue={item?.body} required/></label>
    </Editor>
  </>;
}
