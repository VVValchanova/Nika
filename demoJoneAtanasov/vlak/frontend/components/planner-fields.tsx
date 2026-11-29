"use client";

import { useRailCopy, useTranslations } from "./locale";

import { ArrowLeftRight, CalendarDays, MapPin, Search } from "lucide-react";
import { useAnimate, useReducedMotion } from "motion/react";
import type { FormEvent } from "react";
import type { Station } from "../lib/types";

export type StationField = "from" | "to";
export type JourneyDraft = { from: string; to: string; day: string };

type Props = {
  draft: JourneyDraft;
  stations?: Station[];
  onChange: (draft: JourneyDraft) => void;
  onFocus?: (field: StationField) => void;
  onSearch: (event: FormEvent<HTMLFormElement>) => void;
  stacked?: boolean;
};

export function PlannerFields({ draft, stations, onChange, onFocus, onSearch, stacked }: Props) {
  const t = useTranslations();
  const display = useRailCopy();
  const [scope, animate] = useAnimate<HTMLFormElement>();
  const reduced = useReducedMotion();
  const options = Array.from(new Set(stations?.map(station => station.name) ?? [draft.from, draft.to]));

  function swap() {
    onChange({ ...draft, from: draft.to, to: draft.from });
    if (reduced || !scope.current) return;
    const first = scope.current.querySelector<HTMLElement>('[data-station="from"]');
    const last = scope.current.querySelector<HTMLElement>('[data-station="to"]');
    if (!first || !last) return;
    const a = first.getBoundingClientRect(), b = last.getBoundingClientRect();
    const frames = { duration: .25, ease: "easeOut" } as const;
    void animate(first, { x: [(b.x - a.x) * .18, 0], y: [(b.y - a.y) * .18, 0], opacity: [.65, 1] }, frames);
    void animate(last, { x: [(a.x - b.x) * .18, 0], y: [(a.y - b.y) * .18, 0], opacity: [.65, 1] }, frames);
  }

  return <form ref={scope} className={stacked ? "planner-form" : "search-form planner-inline"} onSubmit={onSearch}>
    <label data-station="from">{t("ui.from")}<div className="input-icon"><MapPin size={17} aria-hidden="true"/>
      <select name="a" aria-label={t("ui.from")} value={draft.from} onFocus={() => onFocus?.("from")}
        onChange={event => onChange({ ...draft, from: event.target.value })}>
        {options.map(name => <option key={name} value={name}>{display(name)}</option>)}
      </select></div></label>
    <button className="swap secondary" type="button" aria-label={t("ui.swap-stations")} onClick={swap}>
      <ArrowLeftRight size={19} aria-hidden="true"/>
    </button>
    <label data-station="to">{t("ui.to-189")}<div className="input-icon"><MapPin size={17} aria-hidden="true"/>
      <select name="b" aria-label={t("ui.to-189")} value={draft.to} onFocus={() => onFocus?.("to")}
        onChange={event => onChange({ ...draft, to: event.target.value })}>
        {options.map(name => <option key={name} value={name}>{display(name)}</option>)}
      </select></div></label>
    <label>{t("ui.date")}<div className="input-icon"><CalendarDays size={17} aria-hidden="true"/>
      <input name="date" aria-label={t("ui.date")} type="date" value={draft.day} onChange={event => onChange({ ...draft, day: event.target.value })}/>
    </div></label>
    <button className="find-train" disabled={draft.from === draft.to || !stations}><Search size={19} aria-hidden="true"/>{t("ui.find-a-train-224")}</button>
  </form>;
}
