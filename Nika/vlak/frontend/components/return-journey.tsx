"use client";

import type { Trip } from "../lib/types";
import { Loading, Notice, useResource } from "./shared";

export function useReturnTrips(outbound: Trip | undefined, date: string) {
  const resource = useResource<Trip[]>(outbound && date
    ? "/trips?" + new URLSearchParams({ a: outbound.to, b: outbound.from, date })
    : undefined);
  const last = outbound?.legs.at(-1);
  const arrival = last ? Date.parse(last.arrival_at) + last.delay * 60_000 : Infinity;
  return {
    error: resource.error,
    trips: resource.value?.filter(({ legs: [first] }) => Date.parse(first.departure_at) + first.delay * 60_000 >= arrival),
  };
}

export function ReturnJourneyPicker({ outbound, date, tripId, options, onDate, onTrip }: {
  outbound: Trip; date: string; tripId: string; options: ReturnType<typeof useReturnTrips>;
  onDate: (date: string) => void; onTrip: (id: string) => void;
}) {
  return <fieldset className="form">
    <legend>Връщане</legend>
    <p>{outbound.to} → {outbound.from}</p>
    <label>Дата на връщане
      <input type="date" value={date} min={outbound.arrival_at.slice(0, 10)} onChange={event => {
        const input = event.currentTarget;
        if (input.validity.valid) onDate(input.value);
      }}/>
    </label>
    {options.error ? <Notice>{options.error}</Notice> : date && !options.trips ? <Loading/> : null}
    {options.trips?.length === 0 && <p role="status">Няма влакове за връщане след пристигането. Избери друга дата.</p>}
    {!!options.trips?.length && <label>Влак за връщане
      <select value={tripId} onChange={event => onTrip(event.target.value)}>
        <option value="">Избери влак</option>
        {options.trips.map(trip => <option key={trip.id} value={trip.id}>
          {trip.leave} – {trip.arrive} · {trip.legs.map(leg => leg.id).join(" / ")}
        </option>)}
      </select>
    </label>}
  </fieldset>;
}
