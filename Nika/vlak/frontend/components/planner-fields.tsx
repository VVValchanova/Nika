"use client";
/*
 * PlannerFields — the booking bar: От ⇄ До, Дата, „Намери влак“. Same component on the
 * home stage and the timetable. Keeps the names „От“, „До“, „Размени гарите“, „Дата“.
 */
import { Search } from "lucide-react";
import type { FormEvent } from "react";
import type { Station } from "../lib/types";
import { DateField } from "./ui/DateField";
import { StationField as StationSelect } from "./ui/StationField";
import { SwapButton } from "./ui/SwapButton";

export type StationField = "from" | "to";
export type JourneyDraft = { from: string; to: string; day: string };

type Props = {
  draft: JourneyDraft;
  stations?: Station[];
  onChange: (draft: JourneyDraft) => void;
  onFocus?: (field: StationField) => void;
  onSearch: (event: FormEvent<HTMLFormElement>) => void;
  variant?: "stage" | "bar";
};

export function PlannerFields({ draft, stations, onChange, onFocus, onSearch, variant = "bar" }: Props) {
  const options = Array.from(new Set(stations?.map(station => station.name) ?? [draft.from, draft.to]));
  return <form className={`planner planner-${variant}`} onSubmit={onSearch}>
    <div className="planner-stations">
      <StationSelect label="От" end="from" name="a" value={draft.from} options={options}
        onFocus={() => onFocus?.("from")} onPick={name => onChange({ ...draft, from: name })}/>
      <SwapButton onSwap={() => onChange({ ...draft, from: draft.to, to: draft.from })}/>
      <StationSelect label="До" end="to" name="b" value={draft.to} options={options}
        onFocus={() => onFocus?.("to")} onPick={name => onChange({ ...draft, to: name })}/>
    </div>
    <DateField value={draft.day} compact={variant === "bar"} onChange={day => onChange({ ...draft, day })}/>
    <button className="button button-primary button-xl planner-submit" disabled={draft.from === draft.to || !stations}>
      <Search size={20} aria-hidden="true"/>Намери влак
    </button>
  </form>;
}
