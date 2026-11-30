"use client";

import { ArrowRight, CornerDownLeft, MapPin, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { api, localDate } from "../../lib/api";
import type { Profile, Station } from "../../lib/types";

type Entry = { label: string; hint: string; href: string; kind: "page" | "station" };

const pages: Entry[] = [
  ["Разписание", "/timetable"], ["Моите билети", "/tickets"], ["Радар на влаковете", "/radar"],
  ["Помощник Nika", "/assistant"], ["Новини и съобщения", "/news"], ["Инфо център", "/info"],
  ["Ръководство", "/guide"], ["Подай сигнал", "/reports"], ["Инсталиране", "/install"],
].map(([label, href]) => ({ label, href, hint: "Страница", kind: "page" as const }));

/** ⌘K / Ctrl+K: jump to a page, a ticket or trains towards a station. */
export function CommandPalette({ user }: { user: Profile | null }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const list = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [stations, setStations] = useState<Station[]>();

  function open() {
    if (!dialog.current || dialog.current.open) return;
    setQuery("");
    setActive(0);
    dialog.current.showModal();
    input.current?.focus();
    if (!stations) api<Station[]>("/stations").then(setStations).catch(() => setStations([]));
  }

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        open();
      }
    }
    window.addEventListener("keydown", key);
    window.addEventListener("nika:palette", open);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("nika:palette", open); };
  });

  const entries = useMemo(() => {
    const day = localDate();
    const all: Entry[] = [
      ...pages,
      ...(user ? [{ label: "Профил", href: "/profile", hint: "Страница", kind: "page" as const }] :
        [{ label: "Вход", href: "/login", hint: "Страница", kind: "page" as const }]),
      ...(user && user.role !== "passenger" ? [{ label: "Проверка на билет", href: "/scanner", hint: "Кондуктор", kind: "page" as const }] : []),
      ...(user?.role === "admin" ? [{ label: "Управление", href: "/admin", hint: "Администратор", kind: "page" as const }] : []),
      ...(stations ?? []).map(station => ({
        label: `Влакове до ${station.name}`, kind: "station" as const, hint: "Гара",
        href: "/timetable?" + new URLSearchParams({ a: station.name === "София" ? "Пловдив" : "София", b: station.name, date: day }),
      })),
    ];
    const needle = query.trim().toLocaleLowerCase("bg");
    return (needle ? all.filter(entry => entry.label.toLocaleLowerCase("bg").includes(needle)) : all).slice(0, 9);
  }, [query, stations, user]);

  function go(entry: Entry | undefined) {
    if (!entry) return;
    dialog.current?.close();
    router.push(entry.href);
  }

  return <dialog ref={dialog} className="palette" aria-label="Бърз преход" onClick={event => {
    if (event.target === dialog.current) dialog.current.close();
  }}>
    <div className="palette-search">
      <Search size={18} aria-hidden="true"/>
      <input ref={input} value={query} placeholder="Гара, страница или билет…" aria-label="Търсене"
        role="combobox" aria-expanded="true" aria-controls={list}
        aria-activedescendant={entries[active] ? `${list}-${active}` : undefined}
        onChange={event => { setQuery(event.target.value); setActive(0); }}
        onKeyDown={event => {
          if (event.key === "ArrowDown") { event.preventDefault(); setActive(value => Math.min(entries.length - 1, value + 1)); }
          if (event.key === "ArrowUp") { event.preventDefault(); setActive(value => Math.max(0, value - 1)); }
          if (event.key === "Enter") { event.preventDefault(); go(entries[active]); }
        }}/>
      <kbd>Esc</kbd>
    </div>
    <ul id={list} role="listbox" aria-label="Резултати">
      {entries.map((entry, index) => <li key={entry.href + entry.label} id={`${list}-${index}`} role="option"
        aria-selected={index === active} onPointerEnter={() => setActive(index)} onClick={() => go(entry)}>
        {entry.kind === "station" ? <MapPin size={16} aria-hidden="true"/> : <ArrowRight size={16} aria-hidden="true"/>}
        <span>{entry.label}</span><small>{entry.hint}</small>
        {index === active && <CornerDownLeft size={14} aria-hidden="true"/>}
      </li>)}
      {!entries.length && <li className="palette-empty">Няма съвпадения.</li>}
    </ul>
  </dialog>;
}
