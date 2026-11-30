"use client";
/*
 * SeatMap — a carriage seen from above: two seats, the aisle, two seats. Each seat is a
 * radio, so arrow keys move between seats and Space picks one. States: free, selected,
 * taken, pending (held for another passenger in this order) and conflict (your pick was
 * just taken) — each carries an icon or text, never colour alone.
 */
import { Check, TriangleAlert, User, X } from "lucide-react";
import { useId, useMemo } from "react";

export type SeatState = "free" | "selected" | "taken" | "pending" | "conflict";
export type SeatInfo = { id: string; coach: number; number: number; state: SeatState; note?: string };

export function SeatMap({ seats, label, onSelect }: { seats: SeatInfo[]; label: string; onSelect: (id: string) => void }) {
  const name = useId();
  const coaches = useMemo(() => {
    const map = new Map<number, SeatInfo[]>();
    for (const seat of seats) map.set(seat.coach, [...(map.get(seat.coach) ?? []), seat]);
    return [...map.entries()].sort(([a], [b]) => a - b).map(([coach, list]) => [coach, list.sort((a, b) => a.number - b.number)] as const);
  }, [seats]);

  return <div className="seat-map" role="radiogroup" aria-label={label}>
    {coaches.map(([coach, list]) => <section key={coach} className="sm-coach" aria-label={`Вагон ${coach}`}>
      <header><span>Вагон {coach}</span><span className="sm-direction" aria-hidden="true">посока на движение →</span></header>
      <div className="sm-grid">
        {list.map(seat => {
          const Icon = seat.state === "selected" ? Check : seat.state === "taken" ? X : seat.state === "pending" ? User :
            seat.state === "conflict" ? TriangleAlert : null;
          const text = { free: "свободно", selected: "избрано", taken: "заето", pending: "за друг пътник", conflict: "вече е заето" }[seat.state];
          return <label key={seat.id} className={`sm-seat seat-${seat.state}`} title={seat.note}>
            <input type="radio" name={name} value={seat.id} checked={seat.state === "selected" || seat.state === "conflict"}
              disabled={seat.state === "taken" || seat.state === "pending"} onChange={() => onSelect(seat.id)}
              aria-label={`Вагон ${coach}, място ${seat.number}, ${text}`}/>
            <span className="sm-number">{seat.number}</span>
            {Icon && <Icon size={12} aria-hidden="true" className="sm-icon"/>}
          </label>;
        })}
      </div>
    </section>)}
    <ul className="sm-legend" aria-label="Легенда">
      <li><i className="seat-free"/>Свободно</li><li><i className="seat-selected"><Check size={10} aria-hidden="true"/></i>Избрано</li>
      <li><i className="seat-taken"><X size={10} aria-hidden="true"/></i>Заето</li><li><i className="seat-pending"><User size={10} aria-hidden="true"/></i>За друг пътник</li>
    </ul>
  </div>;
}
