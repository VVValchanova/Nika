"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

const key = "vlak-appearance";
const query = "(prefers-color-scheme: dark)";
type Choice = "light" | "dark" | "system";
export type Palette = "light" | "dark";

function readChoice(): Choice {
  try {
    const value = localStorage.getItem(key);
    if (value === "light" || value === "dark" || value === "system") return value;
  } catch {}
  return fallback;
}

let fallback: Choice = "system";

function snapshot() {
  const choice = readChoice();
  const palette = choice === "system" ? matchMedia(query).matches ? "dark" : "light" : choice;
  return `${choice}:${palette}`;
}

function subscribe(update: () => void) {
  const media = matchMedia(query);
  media.addEventListener("change", update);
  window.addEventListener("storage", update);
  window.addEventListener(key, update);
  return () => {
    media.removeEventListener("change", update);
    window.removeEventListener("storage", update);
    window.removeEventListener(key, update);
  };
}

export function usePalette() {
  return useSyncExternalStore(subscribe, snapshot, () => "system:light").split(":")[1] as Palette;
}

const choices = [["system", "Системна", Monitor], ["light", "Светла", Sun], ["dark", "Тъмна", Moon]] as const;

/** Compact segmented icon control: system / light / dark. */
export function ThemeControl() {
  const [choice, palette] = useSyncExternalStore(subscribe, snapshot, () => "system:light").split(":");
  useEffect(() => {
    document.documentElement.dataset.theme = palette;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", palette === "dark" ? "#07080A" : "#F4F4F1");
  }, [palette]);
  return <div className="theme-control" role="radiogroup" aria-label="Тема">
    {choices.map(([value, label, Icon]) => <label key={value} title={label}>
      <input type="radio" name="theme" value={value} checked={choice === value} aria-label={label} onChange={() => {
        fallback = value;
        try { localStorage.setItem(key, value); } catch {}
        window.dispatchEvent(new Event(key));
      }}/>
      <Icon size={16} aria-hidden="true"/>
    </label>)}
  </div>;
}
