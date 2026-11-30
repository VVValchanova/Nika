"use client";

import Link from "next/link";
import { TrainFront, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { api, localTime } from "../../lib/api";
import type { Ticket } from "../../lib/types";

const spring = { type: "spring", stiffness: 420, damping: 34 } as const;

/** "Dynamic island" under the masthead: the next upcoming ticket, morphing into a mini ticket. */
export function NextTrip() {
  const pathname = usePathname();
  const [ticket, setTicket] = useState<Ticket>();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    api<Ticket[]>("/tickets").then(list => {
      const now = Date.now();
      const next = list.filter(item => item.status === "valid" && Date.parse(item.departure_at) >= now)
        .sort((a, b) => Date.parse(a.departure_at) - Date.parse(b.departure_at))[0];
      if (active) setTicket(next);
    }).catch(() => {});
    return () => { active = false; };
  }, [pathname]);

  if (!ticket || pathname.startsWith("/tickets") || pathname.startsWith("/purchase")) return null;
  return <div className="island-anchor">
    <motion.div layout className="island" data-open={open} transition={spring}>
      <AnimatePresence initial={false} mode="popLayout">
        {!open ? <motion.button key="pill" type="button" className="island-pill" onClick={() => setOpen(true)}
          aria-expanded={false} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <TrainFront size={15} aria-hidden="true"/>
          <span>Следващ влак</span><b className="mono">{ticket.leave}</b><span className="island-route">{ticket.from} → {ticket.to}</span>
        </motion.button> : <motion.div key="card" className="island-card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="island-card-head"><span className="eyebrow">Следващ влак · {ticket.legs.map(leg => leg.id).join(" / ")}</span>
            <button type="button" className="ghost" aria-label="Затвори" onClick={() => setOpen(false)}><X size={16} aria-hidden="true"/></button></div>
          <p className="island-times mono"><b>{ticket.leave}</b><i aria-hidden="true"/><b>{ticket.arrive}</b></p>
          <p className="island-stations"><span>{ticket.from}</span><span>{ticket.to}</span></p>
          <p className="island-meta">{localTime(ticket.departure_at)} · {ticket.klass} клас</p>
          <Link className="button" href="/tickets" onClick={() => setOpen(false)}>Към билета</Link>
        </motion.div>}
      </AnimatePresence>
    </motion.div>
  </div>;
}
