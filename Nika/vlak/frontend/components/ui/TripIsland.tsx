"use client";
/*
 * TripIsland — the „Следваща спирка“ island: when the signed-in passenger travels today,
 * a pill under the nav shows the next departure and expands (shared layout) into the
 * trip details and a „Покажи QR“ shortcut to the ticket.
 */
import Link from "next/link";
import { QrCode, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { api, localDate } from "../../lib/api";
import type { Ticket } from "../../lib/types";
import { delayChip } from "./StatusChip";

const spring = { type: "spring", stiffness: 380, damping: 30 } as const;

export function TripIsland() {
  const pathname = usePathname();
  const [ticket, setTicket] = useState<Ticket>();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    api<Ticket[]>("/tickets").then(list => {
      const now = Date.now(), today = localDate();
      const next = list.filter(item => item.status === "valid" && Date.parse(item.arrival_at) >= now && item.departure_at.slice(0, 10) === today)
        .sort((a, b) => Date.parse(a.departure_at) - Date.parse(b.departure_at))[0];
      if (active) setTicket(next);
    }).catch(() => {});
    return () => { active = false; };
  }, [pathname]);

  if (!ticket || pathname.startsWith("/tickets") || pathname.startsWith("/purchase") || pathname.startsWith("/scanner")) return null;
  const delay = Math.max(0, ...ticket.legs.map(leg => leg.delay));
  return <div className="trip-island-anchor">
    <motion.div layout className="trip-island" data-open={open || undefined} transition={spring}>
      <AnimatePresence initial={false} mode="popLayout">
        {!open ? <motion.button key="pill" type="button" className="ti-pill" aria-expanded={false} onClick={() => setOpen(true)}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <i className="ti-pulse" aria-hidden="true"/><span>Следваща спирка</span><b>{ticket.leave}</b>
          <span className="ti-route">{ticket.from} → {ticket.to}</span>
        </motion.button> : <motion.div key="card" className="ti-card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="ti-head"><span>Днес · <code>{ticket.legs.map(leg => leg.id).join(" / ")}</code></span>
            <button type="button" className="icon-button" aria-label="Затвори" onClick={() => setOpen(false)}><X size={16} aria-hidden="true"/></button></div>
          <p className="ti-times"><b>{ticket.leave}</b><span aria-hidden="true"/><b>{ticket.arrive}</b></p>
          <p className="ti-stations"><span>{ticket.from}</span><span>{ticket.to}</span></p>
          {delayChip(delay)}
          <Link className="button button-primary" href="/tickets" onClick={() => setOpen(false)}><QrCode size={18} aria-hidden="true"/>Покажи QR</Link>
        </motion.div>}
      </AnimatePresence>
    </motion.div>
  </div>;
}
