"use client";

import { Expand, Minus, Plus } from "lucide-react";
import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as LibreMap, Marker } from "maplibre-gl";
import { useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { bulgaria, countries, countryBounds, geoLabels, interpolate, lineData, mapColors, mapStyle, partialRoute,
  position, routePoints, type Point, type TrainPosition } from "../lib/rail-map";
import type { Line, Station } from "../lib/types";
import { usePalette } from "./theme";

const noTrains: TrainPosition[] = [];
const noStops: string[] = [];
const noLines: Line[] = [];

type MapProps = {
  stations: Station[];
  lines?: Line[];
  trains?: TrainPosition[];
  route?: string[];
  selectedTrain?: string;
  onStation?: (name: string) => void;
  onTrain?: (id: string) => void;
};

type PinData = { label: string; coordinates: Point; kind: string; active?: boolean; stop?: number; click?: () => void };
type Pin = { marker: Marker; element: HTMLElement; frame?: number; target: Point };
const tightLayout = () => typeof window !== "undefined" && window.innerWidth <= 620;

function fit(map: LibreMap, duration: number) {
  const narrow = map.getContainer().clientWidth < 440;
  map.fitBounds(countryBounds, { padding: narrow ? 18 : 44, duration, maxZoom: 7 });
}

export function RailMap({
  stations, lines = noLines, trains = noTrains, route = noStops, selectedTrain, onStation, onTrain,
}: MapProps) {
  const root = useRef<HTMLDivElement>(null);
  const map = useRef<LibreMap | null>(null);
  const mapModule = useRef<typeof import("maplibre-gl") | null>(null);
  const pins = useRef(new Map<string, Pin>());
  const handlers = useRef({ onStation, onTrain });
  const [state, setState] = useState<"loading" | "available" | "fallback">("loading");
  const palette = usePalette();
  const reduce = useReducedMotion();
  const network = useMemo(() => lines.map(line => routePoints(line.stops, stations)), [lines, stations]);
  const points = useMemo(() => routePoints(route, stations), [route, stations]);

  useEffect(() => { handlers.current = { onStation, onTrain }; }, [onStation, onTrain]);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let cancelled = false;
    let scene: LibreMap | undefined;
    const currentPins = pins.current;
    import("maplibre-gl").then(module => {
      if (cancelled) return;
      mapModule.current = module;
      scene = new module.Map({
        container: element, style: mapStyle(), center: [25.45, 42.8], zoom: 6,
        minZoom: 4, maxZoom: 12, maxPitch: 70, maxBounds: [[16, 36], [35, 49]],
        scrollZoom: false, dragRotate: false, pitchWithRotate: false, attributionControl: false,
      });
      map.current = scene;
      scene.getCanvas().setAttribute("aria-label", "Панорама на България. Използвайте стрелките за местене.");
      const observer = new ResizeObserver(() => scene?.resize());
      observer.observe(element);
      scene.once("remove", () => observer.disconnect());
      scene.on("webglcontextlost", () => { if (!cancelled) setState("fallback"); });
      scene.once("load", () => {
        if (cancelled || !scene) return;
        fit(scene, 0);
        setState("available");
      });
    }).catch(() => { if (!cancelled) setState("fallback"); });
    return () => {
      cancelled = true;
      for (const pin of currentPins.values()) {
        if (pin.frame !== undefined) cancelAnimationFrame(pin.frame);
        pin.marker.remove();
      }
      currentPins.clear();
      scene?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const scene = map.current;
    if (state !== "available" || !scene) return;
    const colors = mapColors[palette];
    scene.setPaintProperty("water", "background-color", colors.water);
    scene.setPaintProperty("land", "fill-color", colors.land);
    scene.setPaintProperty("bulgaria", "fill-color", colors.country);
    scene.setPaintProperty("border", "line-color", colors.outline);
    scene.setPaintProperty("network", "line-color", colors.network);
    scene.setPaintProperty("route", "line-color", colors.route);
  }, [palette, state]);

  useEffect(() => {
    const scene = map.current;
    if (state !== "available" || !scene) return;
    (scene.getSource("network") as GeoJSONSource).setData(lineData(network));
  }, [network, state]);

  useEffect(() => {
    const scene = map.current;
    if (state !== "available" || !scene) return;
    const source = scene.getSource("route") as GeoJSONSource;
    if (reduce || points.length < 2) {
      source.setData(lineData([points]));
      return;
    }
    let frame: number;
    const start = performance.now();
    function draw(now: number) {
      const progress = Math.min(1, (now - start) / 440);
      source.setData(lineData([partialRoute(points, progress)]));
      if (progress < 1) frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [points, reduce, state]);

  useEffect(() => {
    const scene = map.current, library = mapModule.current;
    if (state !== "available" || !scene || !library) return;
    const nodes = new Map<string, PinData>();
    for (const label of geoLabels) nodes.set("label:" + label.name, {
      label: label.name, coordinates: label.position, kind: "place-label " + (label.kind ?? ""),
    });
    for (const station of stations) {
      const stop = route.indexOf(station.name);
      nodes.set("station:" + station.name, {
        label: station.name, coordinates: position(station), kind: "station-pin", active: stop >= 0, stop,
        click: () => handlers.current.onStation?.(station.name),
      });
    }
    for (const train of trains) nodes.set("train:" + train.id, {
      label: train.id, coordinates: position(train), kind: "train-pin",
      active: selectedTrain === train.id, click: () => handlers.current.onTrain?.(train.id),
    });
    for (const [key, pin] of pins.current) {
      if (nodes.has(key)) continue;
      if (pin.frame !== undefined) cancelAnimationFrame(pin.frame);
      pin.marker.remove();
      pins.current.delete(key);
    }
    for (const [key, data] of nodes) {
      let pin = pins.current.get(key);
      if (!pin) {
        const element = document.createElement(data.click ? "button" : "span");
        const caption = document.createElement("span");
        caption.textContent = data.label;
        element.append(caption);
        if (data.click) {
          element.setAttribute("type", "button");
          element.setAttribute("aria-label", data.kind === "train-pin" ? "Влак " + data.label : "Гара " + data.label);
          element.addEventListener("click", event => { event.stopPropagation(); data.click?.(); });
        }
        const marker = new library.Marker({ element, pitchAlignment: "viewport", anchor: "center" })
          .setLngLat(data.coordinates).addTo(scene);
        pin = { marker, element, target: data.coordinates };
        pins.current.set(key, pin);
      }
      pin.element.className = "maplibregl-marker " + data.kind;
      pin.element.dataset.active = String(Boolean(data.active));
      if (data.click) pin.element.setAttribute("aria-pressed", String(Boolean(data.active)));
      if (data.stop !== undefined) pin.element.style.setProperty("--stop-delay", `${Math.min(7, data.stop) * 52}ms`);
      if (data.coordinates[0] !== pin.target[0] || data.coordinates[1] !== pin.target[1]) {
        const moving = pin;
        moving.target = data.coordinates;
        if (moving.frame !== undefined) cancelAnimationFrame(moving.frame);
        if (reduce) moving.marker.setLngLat(data.coordinates);
        else {
          const start = performance.now();
          const from = moving.marker.getLngLat().toArray();
          function move(now: number) {
            const progress = Math.min(1, (now - start) / 900);
            moving.marker.setLngLat(interpolate(from, data.coordinates, 1 - (1 - progress) ** 2));
            if (progress < 1) moving.frame = requestAnimationFrame(move);
          }
          moving.frame = requestAnimationFrame(move);
        }
      }
    }
  }, [route, stations, trains, selectedTrain, state, reduce]);

  const target = useRef<Point | null>(null);
  useEffect(() => {
    const train = trains.find(item => item.id === selectedTrain);
    target.current = train ? position(train) : null;
  }, [trains, selectedTrain]);

  useEffect(() => {
    const scene = map.current;
    if (state !== "available" || !scene || !selectedTrain || !target.current) return;
    scene.easeTo({ center: target.current, duration: reduce ? 0 : 640, zoom: Math.max(scene.getZoom(), 6.35),
      offset: tightLayout() ? [0, -45] : [0, 0] });
  }, [selectedTrain, state, reduce]);

  const [fallbackZoom, setFallbackZoom] = useState(1);
  function changeZoom(direction: number) {
    if (state === "available") {
      const scene = map.current;
      if (scene) scene.zoomTo(scene.getZoom() + direction, { duration: reduce ? 0 : 220 });
    } else setFallbackZoom(value => Math.min(2, Math.max(1, value + direction * .25)));
  }

  return <div className="rail-map" aria-label="Интерактивна карта на България" data-map-state={state}>
    <div ref={root} className="rail-map-canvas" hidden={state === "fallback"}/>
    {state !== "available" && <FallbackMap stations={stations} trains={trains} network={network}
      points={points} route={route} selectedTrain={selectedTrain} zoom={fallbackZoom}
      onStation={onStation} onTrain={onTrain}/>}
    <div className="map-overlay-controls" aria-label="Контроли на картата">
      <button className="map-tool" type="button" onClick={() => {
        if (state === "available" && map.current) fit(map.current, reduce ? 0 : 400);
        else setFallbackZoom(1);
      }} title="Покажи цяла България" aria-label="Покажи цяла България"><Expand size={17} aria-hidden="true"/></button>
      <button className="map-tool" aria-label="Увеличи" type="button" onClick={() => changeZoom(1)}><Plus size={17} aria-hidden="true"/></button>
      <button className="map-tool" aria-label="Намали" type="button" onClick={() => changeZoom(-1)}><Minus size={17} aria-hidden="true"/></button>
    </div>
    {route.length >= 2 && <div className="map-route-key"><i/> Схематичен маршрут</div>}
    <div className="map-attribution"><a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a>
      <span aria-hidden="true"> · </span><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a></div>
  </div>;
}

function project([lng, lat]: Point): Point {
  const mercator = Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI;
  return [(lng - 25.45) * 87 + 360, (47.45 - mercator) * 87 + 212];
}

function pathOf(points: number[][]) {
  return points.map(([x, y], index) => (index === 0 ? "M" : "L") + project([x, y]).join(",")).join("");
}

function FallbackMap({ stations, trains = noTrains, network, points, route = noStops, selectedTrain, zoom, onStation, onTrain }:
  Omit<MapProps, "lines"> & { network: Point[][]; points: Point[]; zoom: number }) {
  const shapes = countries.features.map(feature => {
    const rings = feature.geometry.type === "Polygon" ? [feature.geometry.coordinates] : feature.geometry.coordinates;
    return <path key={feature.properties.country} className={feature === bulgaria ? "fallback-bulgaria" : "fallback-country"}
      d={rings.map(polygon => polygon.map(line => pathOf(line) + "Z").join("")).join("")}/>;
  });

  function pin(at: Point, label: string, kind: string, active: boolean, select?: () => void) {
    const [x, y] = project(at);
    return <button type="button" key={kind + label} className={kind} style={{ left: `${x / 7.2}%`, top: `${y / 4.24}%` }}
      aria-pressed={active} data-active={active} onClick={select} aria-label={(kind === "train-pin" ? "Влак " : "Гара ") + label}>
      <span>{label}</span>
    </button>;
  }

  return <div className="map-fallback" aria-label="Резервна 2D карта">
    <div style={{ transform: `scale(${zoom})` }} className="fallback-world">
      <svg viewBox="0 0 720 424" aria-hidden="true" preserveAspectRatio="none">
        {shapes}
        {network.map((path, index) => <path key={index} className="fallback-network" d={pathOf(path)}/>)}
        {!!points.length && <path className="fallback-route" d={pathOf(points)}/>}
      </svg>
      {stations.map(station => pin(position(station), station.name, "station-pin", route.includes(station.name), () => onStation?.(station.name)))}
      {trains.map(train => pin(position(train), train.id, "train-pin", train.id === selectedTrain, () => onTrain?.(train.id)))}
    </div>
  </div>;
}
