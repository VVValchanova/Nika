"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, message } from "../lib/api";
import type { Trip } from "../lib/types";
import { Loading, Notice } from "./shared";
import { SeatMap, type SeatInfo } from "./ui/SeatMap";

export type Travel = { a: string; b: string; date: string; trip_id: string };
type Seat = Pick<SeatInfo, "id" | "coach" | "number"> & {
  state: "free" | "held" | "taken";
  passenger?: number;
};
type Inventory = { course: string; seats: Seat[] }[];

export function useSeatHolds(route: Travel, klass: number, checkoutId: string, active: boolean) {
  const [data, setData] = useState<{ query: string; inventory: Inventory }>();
  const [pending, setPending] = useState(false);
  const [connectionError, setConnectionError] = useState("");
  const [selectionError, setSelectionError] = useState("");
  const snapshot = useRef<Inventory>(undefined);
  const version = useRef(0);
  const reading = useRef<number>(undefined);
  const mutating = useRef(false);
  const query = new URLSearchParams({ ...route, klass: String(klass), checkout_id: checkoutId }).toString();
  const invalidate = useCallback(() => ++version.current, []);

  const accept = useCallback((result: Inventory) => {
    snapshot.current = result;
    setData({ query, inventory: result });
    setConnectionError("");
  }, [query]);

  const refresh = useCallback(async () => {
    if (mutating.current || reading.current === version.current) return;
    const sequence = ++version.current;
    reading.current = sequence;
    try {
      const result = await api<Inventory>("/tickets/seats?" + query);
      if (sequence !== version.current) return;
      if (snapshot.current?.some(({ course, seats }, leg) => seats.some(seat => seat.passenger !== undefined
        && result[leg]?.course === course
        && !result[leg].seats.some(current => current.id === seat.id && current.passenger === seat.passenger)))) {
        setSelectionError("Задържането на мястото е изтекло. Избери място отново.");
      }
      accept(result);
    } catch (error) {
      if (sequence === version.current) setConnectionError(message(error));
    } finally {
      if (reading.current === sequence) reading.current = undefined;
    }
  }, [accept, query]);

  useEffect(() => {
    if (!active) return;
    const sync = () => { if (!document.hidden) void refresh(); };
    sync();
    const timer = window.setInterval(sync, 2500);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      invalidate();
      window.clearInterval(timer);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [active, invalidate, refresh]);

  async function mutate(action: () => Promise<void>) {
    if (mutating.current) return false;
    mutating.current = true;
    ++version.current;
    setSelectionError("");
    setPending(true);
    try {
      await action();
      return true;
    } catch (error) {
      setSelectionError(message(error));
      return false;
    } finally {
      mutating.current = false;
      setPending(false);
    }
  }

  async function choose(passenger: number, leg: number, seat: string | null) {
    const applied = await mutate(async () => {
      accept(await api<Inventory>("/tickets/seats/hold", "PUT",
        { ...route, klass, checkout_id: checkoutId, passenger, leg, seat }));
    });
    if (!applied) void refresh();
  }

  async function release(keepPassengers = 0) {
    return mutate(async () => {
      await api("/tickets/seats/release", "POST", { checkout_id: checkoutId, keep_passengers: keepPassengers });
      if (snapshot.current) {
        accept(snapshot.current.map(leg => ({
          ...leg, seats: leg.seats.map(seat => seat.passenger !== undefined && seat.passenger >= keepPassengers
            ? { ...seat, passenger: undefined, state: "free" } : seat),
        })));
      }
    });
  }

  return { inventory: data?.query === query ? data.inventory : undefined,
    pending, connectionError, selectionError, refresh, choose, release };
}

export function SeatPicker({ trip, count, holds, disabled, onSelection, title = "Избор на място" }: {
  trip: Trip; count: number; holds: ReturnType<typeof useSeatHolds>; disabled: boolean; onSelection: () => void; title?: string;
}) {
  const [activePassenger, setActivePassenger] = useState(0);
  const passenger = Math.min(activePassenger, count - 1);
  return <fieldset className="seat-picker" aria-busy={holds.pending}>
    <legend>{title}</legend>
    <p>Избраното място се задържа за 5 минути. Можеш да продължиш и без избрано място.</p>
    {holds.selectionError && <Notice>{holds.selectionError}</Notice>}
    {holds.connectionError && <div>
      <Notice>{holds.connectionError}</Notice>
      <button className="button button-secondary" type="button" onClick={() => void holds.refresh()}>Опитай отново</button>
    </div>}
    {count > 1 && <label>Места за пътник<select value={passenger} disabled={disabled || holds.pending}
      onChange={event => setActivePassenger(Number(event.target.value))}>
      {Array.from({ length: count }, (_, index) => <option key={index} value={index}>Пътник {index + 1}</option>)}
    </select></label>}
    {!holds.inventory && !holds.connectionError && <Loading/>}
    {holds.inventory && trip.legs.map((leg, part) => {
      const options = holds.inventory?.[part]?.seats ?? [];
      const blocked = disabled || !!holds.connectionError;
      const chosen = options.find(seat => seat.passenger === passenger);
      function choose(seat: string | null) {
        if (holds.pending) return;
        onSelection();
        void holds.choose(passenger, part, seat);
      }
      return <section className="seat-picker-leg" key={leg.course}>
        {trip.legs.length > 1 && <h3>{leg.from} → {leg.to}</h3>}
        <SeatMap label={`Място за пътник ${passenger + 1}, ${leg.from} – ${leg.to}`}
          seats={options.map(seat => ({
            ...seat, state: seat.passenger === passenger ? "selected" : seat.state,
          }))}
          disabled={blocked}
          onSelect={choose}/>
        {chosen && <div className="actions">
          <button className="button button-secondary" type="button" disabled={blocked || holds.pending}
            onClick={() => choose(null)}>Освободи мястото</button>
        </div>}
      </section>;
    })}
  </fieldset>;
}
