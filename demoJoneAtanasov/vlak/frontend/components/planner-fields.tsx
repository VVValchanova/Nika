"use client";

import { ArrowUpDown, Search } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState, type FormEvent } from "react";
import type { Station } from "../lib/types";
import { StationPicker } from "./ui/StationPicker";

export type StationField = "from" | "to";
export type JourneyDraft = { from: string; to: string; day: string };
export const popularStations = ["София", "Пловдив", "Варна", "Бургас", "Стара Загора", "Русе"];

type Props = {
  draft: JourneyDraft;
  stations?: Station[];
  onChange: (draft: JourneyDraft) => void;
  onFocus?: (field: StationField) => void;
  onSearch: (event: FormEvent<HTMLFormElement>) => void;
  variant?: "hero" | "bar";
};

/** От ⇄ До | Дата | „Намери влак“ — the floating glass command bar. */
export function PlannerFields({ draft, stations, onChange, onFocus, onSearch, variant = "bar" }: Props) {
  const reduce = useReducedMotion();
  const [turns, setTurns] = useState(0);
  const options = Array.from(new Set(stations?.map(station => station.name) ?? [draft.from, draft.to]));

  return <form className={`planner planner-${variant}`} onSubmit={onSearch}>
    <div className="planner-stations">
      <StationPicker label="От" marker="from" name="a" value={draft.from} options={options} popular={popularStations}
        onFocus={() => onFocus?.("from")} onChange={event => onChange({ ...draft, from: event.target.value })}/>
      <button className="planner-swap" type="button" aria-label="Размени гарите" onClick={() => {
        onChange({ ...draft, from: draft.to, to: draft.from });
        setTurns(value => value + 1);
      }}>
        <motion.span animate={{ rotate: reduce ? 0 : turns * 180 }} transition={{ type: "spring", stiffness: 420, damping: 34 }}>
          <ArrowUpDown size={18} aria-hidden="true"/>
        </motion.span>
      </button>
      <StationPicker label="До" marker="to" name="b" value={draft.to} options={options} popular={popularStations}
        onFocus={() => onFocus?.("to")} onChange={event => onChange({ ...draft, to: event.target.value })}/>
    </div>
    <label className="planner-date"><span>Дата</span>
      <input name="date" aria-label="Дата" type="date" value={draft.day} onChange={event => onChange({ ...draft, day: event.target.value })}/>
    </label>
    <button className="planner-submit" disabled={draft.from === draft.to || !stations}>
      <Search size={18} aria-hidden="true"/>Намери влак
    </button>
  </form>;
}
