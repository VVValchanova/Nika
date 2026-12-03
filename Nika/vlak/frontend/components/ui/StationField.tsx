"use client";
/*
 * StationField — the „От“ / „До“ field. A native <select> underneath keeps it keyboard-first
 * (type the first letters to jump), screen-reader friendly and test-stable; on top we draw
 * a large field with the thread end-point marker. Recent picks come first, then popular.
 */
import { useSyncExternalStore, type SelectHTMLAttributes } from "react";

const key = "nika-recent-stations";
const listeners = new Set<() => void>();
function readRecent(): string {
  try { return localStorage.getItem(key) ?? "[]"; } catch { return "[]"; }
}
export function rememberStation(name: string) {
  try {
    const list = [name, ...JSON.parse(readRecent()).filter((item: string) => item !== name)].slice(0, 4);
    localStorage.setItem(key, JSON.stringify(list));
    listeners.forEach(listener => listener());
  } catch { /* storage is optional */ }
}
const subscribe = (listener: () => void) => { listeners.add(listener); return () => listeners.delete(listener); };

export const popularStations = ["София", "Пловдив", "Варна", "Бургас", "Стара Загора", "Русе"];

export function StationField({ label, value, options, end, onPick, ...rest }:
  Omit<SelectHTMLAttributes<HTMLSelectElement>, "children" | "onChange"> & {
    label: "От" | "До"; value: string; options: string[]; end: "from" | "to"; onPick: (name: string) => void;
  }) {
  const recent: string[] = JSON.parse(useSyncExternalStore(subscribe, readRecent, () => "[]"));
  const first = recent.filter(name => options.includes(name));
  const popular = popularStations.filter(name => options.includes(name) && !first.includes(name));
  const rest_ = options.filter(name => !first.includes(name) && !popular.includes(name)).sort((a, b) => a.localeCompare(b, "bg"));
  const grouped = options.length > 6;
  return <label className="station-field" data-station={end}>
    <span className="sf-label">{label}</span>
    <i className={`sf-end sf-${end}`} aria-hidden="true"/>
    <select aria-label={label} value={value} onChange={event => { rememberStation(event.target.value); onPick(event.target.value); }} {...rest}>
      {grouped ? <>
        {first.length > 0 && <optgroup label="Последни">{first.map(name => <option key={"r" + name} value={name}>{name}</option>)}</optgroup>}
        <optgroup label="Популярни">{popular.map(name => <option key={name}>{name}</option>)}</optgroup>
        <optgroup label="Всички гари">{rest_.map(name => <option key={name}>{name}</option>)}</optgroup>
      </> : options.map(name => <option key={name}>{name}</option>)}
    </select>
  </label>;
}
