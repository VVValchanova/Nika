/*
 * network-geometry.ts — turns real station coordinates and line definitions into
 * screen-space "threads" (polylines with arc length) for NetworkField and NetworkStatic.
 * Pure functions, no DOM: easy to test and to explain.
 */
import { bulgaria } from "../../lib/rail-map";
import type { Line, Station } from "../../lib/types";

export type Point = [number, number];
export type Thread = { points: Point[]; lengths: number[]; total: number; kind: "line" | "route" | "border" };
export type Frame = { width: number; height: number; focus: "right" | "center" | "full" | "top" };

const [west, east, south, north] = [22.3, 28.65, 41.2, 44.25];
const squash = Math.cos(42.7 * Math.PI / 180);

/** Equirectangular projection scaled to fit a box; good enough for a country this size. */
export function projector({ width, height, focus }: Frame) {
  const narrow = width < 720;
  const areaW = focus === "full" || narrow ? width * .92 : focus === "right" ? width * .55 : focus === "top" ? width * .66 : width * .8;
  const areaH = narrow ? height * .42 : focus === "top" ? height * .52 : height * .74;
  const scale = Math.min(areaW / ((east - west) * squash), areaH / (north - south));
  const mapW = (east - west) * squash * scale, mapH = (north - south) * scale;
  const left = focus === "right" && !narrow ? width - mapW - width * .04 : (width - mapW) / 2;
  const top = narrow && focus !== "full" ? height * .08 : focus === "top" ? height * .1 : (height - mapH) / 2;
  return (lon: number, lat: number): Point => [left + (lon - west) * squash * scale, top + (north - lat) * scale];
}

function measure(points: Point[], kind: Thread["kind"]): Thread {
  const lengths = [0];
  for (let index = 1; index < points.length; index++) {
    const [ax, ay] = points[index - 1], [bx, by] = points[index];
    lengths.push(lengths[index - 1] + Math.hypot(bx - ax, by - ay));
  }
  return { points, lengths, total: lengths[lengths.length - 1] ?? 0, kind };
}

/** The stops between two stations on the first line serving both; otherwise the given list. */
export function routeStops(route: string[], lines: Line[]) {
  if (route.length !== 2) return route;
  const [from, to] = route;
  for (const line of lines) {
    const a = line.stops.indexOf(from), b = line.stops.indexOf(to);
    if (a >= 0 && b >= 0) return a < b ? line.stops.slice(a, b + 1) : line.stops.slice(b, a + 1).reverse();
  }
  return route;
}

export function buildThreads(stations: Station[], lines: Line[], route: string[], frame: Frame) {
  const project = projector(frame);
  const byName = new Map(stations.map(station => [station.name, project(station.lon, station.lat)]));
  const along = (names: string[]) => names.flatMap(name => byName.get(name) ? [byName.get(name)!] : []);
  const threads: Thread[] = lines.map(line => measure(along(line.stops), "line")).filter(thread => thread.points.length > 1);
  const lit = along(routeStops(route, lines));
  if (lit.length > 1) threads.push(measure(lit, "route"));
  const rings = bulgaria.geometry.type === "Polygon" ? [bulgaria.geometry.coordinates] : bulgaria.geometry.coordinates;
  for (const polygon of rings) {
    const outer = polygon[0];
    // Thin the outline: one vertex every few is enough at screen size.
    const step = Math.max(1, Math.floor(outer.length / 260));
    threads.push(measure(outer.filter((_, index) => index % step === 0).map(([lon, lat]) => project(lon, lat)), "border"));
  }
  const nodes = stations.map(station => ({ name: station.name, at: byName.get(station.name)!, lit: route.includes(station.name) }));
  return { threads, nodes, project };
}
