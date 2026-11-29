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

export function ThemeControl() {
  const [choice, palette] = useSyncExternalStore(subscribe, snapshot, () => "system:light").split(":");
  const Icon = choice === "light" ? Sun : choice === "dark" ? Moon : Monitor;
  useEffect(() => {
    document.documentElement.dataset.theme = palette;
    const canvas = getComputedStyle(document.documentElement).getPropertyValue("--canvas").trim();
    if (canvas) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", canvas);
  }, [palette]);
  return <label className="theme-control">
    <Icon size={17} aria-hidden="true"/>
    <select aria-label="Тема" value={choice} onChange={event => {
      const value = event.target.value as Choice;
      fallback = value;
      try { localStorage.setItem(key, value); } catch {}
      window.dispatchEvent(new Event(key));
    }}>
      <option value="system">Системна</option>
      <option value="light">Светла</option>
      <option value="dark">Тъмна</option>
    </select>
  </label>;
}
