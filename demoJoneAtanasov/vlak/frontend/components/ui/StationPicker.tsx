"use client";

import type { SelectHTMLAttributes } from "react";

/**
 * Station field. A native <select> underneath keeps it fully keyboard and screen-reader
 * operable (and keeps the „От“ / „До“ combobox names); popular stations come first.
 */
export function StationPicker({ label, value, options, popular = [], marker, ...rest }:
  Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> & {
    label: "От" | "До"; value: string; options: string[]; popular?: string[]; marker: "from" | "to";
  }) {
  const top = popular.filter(name => options.includes(name));
  const others = options.filter(name => !top.includes(name)).sort((a, b) => a.localeCompare(b, "bg"));
  return <label className="station-picker" data-station={marker}>
    <span className="station-picker-label">{label}</span>
    <i className={`station-dot station-dot-${marker}`} aria-hidden="true"/>
    <select aria-label={label} value={value} {...rest}>
      {top.length > 0 && others.length > 0 ? <>
        <optgroup label="Популярни">{top.map(name => <option key={name}>{name}</option>)}</optgroup>
        <optgroup label="Всички гари">{others.map(name => <option key={name}>{name}</option>)}</optgroup>
      </> : options.map(name => <option key={name}>{name}</option>)}
    </select>
  </label>;
}
