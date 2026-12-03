"use client";
/*
 * Sheet — a native modal <dialog> (focus trap, Esc to close and focus return come free).
 * Centred panel on desktop, a sheet rising from the bottom on phones, blurred backdrop.
 */
import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

export function Sheet({ open, onClose, title, children, wide }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);
  return <dialog ref={dialog} className={`sheet ${wide ? "sheet-wide" : ""}`} aria-labelledby={heading} onClose={onClose}
    onClick={event => { if (event.target === dialog.current) onClose(); }}>
    <header className="sheet-head"><h2 id={heading}>{title}</h2>
      <button type="button" className="icon-button" aria-label="Затвори" onClick={onClose}><X size={20} aria-hidden="true"/></button>
    </header>
    <div className="sheet-body">{children}</div>
  </dialog>;
}
