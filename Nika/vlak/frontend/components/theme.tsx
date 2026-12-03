"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { Segmented } from "./ui/Segmented";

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

/*
 * ThemeControl — system / light („Ден“) / dark („Нощ“) as a small segmented pill with a
 * sliding thumb. Accessible name „Тема“; the choice is applied before first paint by themeScript.
 */
export function ThemeControl() {
  const [choice, palette] = useSyncExternalStore(subscribe, snapshot, () => "system:light").split(":") as [Choice, Palette];
  useEffect(() => {
    document.documentElement.dataset.theme = palette;
    document.querySelectorAll('meta[name="theme-color"]').forEach(meta => meta.setAttribute("content", palette === "dark" ? "#0B0D2B" : "#EAF6F5"));
  }, [palette]);
  return <Segmented label="Тема" size="sm" hideLabels value={choice} onChange={value => {
    fallback = value;
    try { localStorage.setItem(key, value); } catch {}
    window.dispatchEvent(new Event(key));
  }} options={[
    { value: "system", label: "Системна", icon: <Monitor size={15} aria-hidden="true"/> },
    { value: "light", label: "Светла", icon: <Sun size={15} aria-hidden="true"/> },
    { value: "dark", label: "Тъмна", icon: <Moon size={15} aria-hidden="true"/> },
  ]}/>;
}
