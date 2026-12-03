"use client";
/*
 * CommandPalette — ⌘K / Ctrl+K for the admin tool: jump to a line, an article or a report,
 * or run an action. A native <dialog> gives focus trapping and Esc; arrows + Enter pick.
 */
import { CornerDownLeft, Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Kbd } from "./Kbd";

export type Command = { id: string; label: string; group: string; icon?: ReactNode; run: () => void };

export function CommandPalette({ commands, open, onOpenChange }: {
  commands: Command[]; open: boolean; onOpenChange: (open: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); onOpenChange(true); }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onOpenChange]);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) { element.showModal(); input.current?.focus(); }
    if (!open && element.open) element.close();
  }, [open]);

  const shown = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("bg");
    return (needle ? commands.filter(command => command.label.toLocaleLowerCase("bg").includes(needle)) : commands).slice(0, 12);
  }, [commands, query]);

  function run(command?: Command) {
    if (!command) return;
    onOpenChange(false);
    setQuery("");
    command.run();
  }

  return <dialog ref={dialog} className="palette" aria-label="Команди" onClose={() => onOpenChange(false)}
    onClick={event => { if (event.target === dialog.current) onOpenChange(false); }}>
    <div className="palette-search">
      <Search size={18} aria-hidden="true"/>
      <input ref={input} value={query} placeholder="Линия, публикация, сигнал или действие…" aria-label="Търсене на команда"
        role="combobox" aria-expanded="true" aria-controls={list}
        aria-activedescendant={shown[active] ? `${list}-${active}` : undefined}
        onChange={event => { setQuery(event.target.value); setActive(0); }}
        onKeyDown={event => {
          if (event.key === "ArrowDown") { event.preventDefault(); setActive(value => Math.min(shown.length - 1, value + 1)); }
          if (event.key === "ArrowUp") { event.preventDefault(); setActive(value => Math.max(0, value - 1)); }
          if (event.key === "Enter") { event.preventDefault(); run(shown[active]); }
        }}/>
      <Kbd>Esc</Kbd>
    </div>
    <ul id={list} role="listbox" aria-label="Резултати">
      {shown.map((command, index) => <li key={command.id} id={`${list}-${index}`} role="option" aria-selected={index === active}
        onPointerEnter={() => setActive(index)} onClick={() => run(command)}>
        {command.icon}<span>{command.label}</span><small>{command.group}</small>
        {index === active && <CornerDownLeft size={14} aria-hidden="true"/>}
      </li>)}
      {!shown.length && <li className="palette-empty" role="option" aria-selected="false">Няма съвпадения.</li>}
    </ul>
  </dialog>;
}
