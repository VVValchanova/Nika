import type { FeatureCollection, LineString, Polygon, MultiPolygon } from "geojson";
import type { LngLatBoundsLike, StyleSpecification } from "maplibre-gl";
import borders from "../public/map/bulgaria.json";
import type { Station } from "./types";

export type Point = [number, number];
export type TrainPosition = {
  id: string; lat: number; lon: number; label?: string; demo?: boolean; updated_at?: string;
  line?: string; to?: string; next?: string; eta?: number; delay?: number; speed?: number;
};

export const countryBounds: LngLatBoundsLike = [[22.1, 41.2], [28.8, 44.28]];
export const countries = borders as FeatureCollection<Polygon | MultiPolygon, { country: string }>;
export const bulgaria = countries.features.find(feature => feature.properties.country === "Bulgaria")!;
export const emptyRoute: FeatureCollection<LineString> = { type: "FeatureCollection", features: [] };

export const geoLabels: { name: string; position: Point; kind?: string }[] = [
  { name: "РУМЪНИЯ", position: [25.54, 44.49] },
  { name: "СЪРБИЯ", position: [21.76, 43.34] },
  { name: "ГЪРЦИЯ", position: [24.76, 40.86] },
  { name: "ТУРЦИЯ", position: [27.61, 41.47] },
  { name: "Черно море", position: [28.8, 42.59], kind: "water" },
  { name: "Рила", position: [23.49, 42.18], kind: "relief" },
  { name: "Стара планина", position: [24.77, 42.8], kind: "relief" },
];

/** „Нощен експрес“ map palette; mirrors the CSS tokens (MapLibre cannot read custom properties). */
/** „Нишка“ map palette; mirrors app/styles/tokens.css (MapLibre cannot read CSS custom properties). */
export const mapColors = {
  light: { water: "#CFEAEC", land: "#E1EEEE", country: "#FFFFFF", outline: "rgba(16,18,58,.22)",
    network: "#355587", route: "#355587", glow: "rgba(124,196,216,.45)", fog: "#EAF6F5", sky: "#EAF6F5" },
  dark: { water: "#080A22", land: "#0B0D2B", country: "#14173F", outline: "rgba(221,242,240,.18)",
    network: "#A9C3CF", route: "#7CC4D8", glow: "rgba(124,196,216,.38)", fog: "#14173F", sky: "#0B0D2B" },
};

export function mapStyle(): StyleSpecification {
  const colors = mapColors.dark;
  return {
    version: 8,
    sources: {
      countries: { type: "geojson", data: countries },
      network: { type: "geojson", data: emptyRoute },
      route: { type: "geojson", data: emptyRoute },
    },
    layers: [
      { id: "water", type: "background", paint: { "background-color": colors.water } },
      { id: "land", type: "fill", source: "countries", paint: { "fill-color": colors.land } },
      { id: "bulgaria", type: "fill", source: "countries",
        filter: ["==", ["get", "country"], "Bulgaria"], paint: { "fill-color": colors.country } },
      { id: "border", type: "line", source: "countries", paint: { "line-color": colors.outline, "line-width": 1 } },
      { id: "network", type: "line", source: "network", layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": colors.network, "line-opacity": .6, "line-width": 1.2 } },
      { id: "route-glow", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": colors.glow, "line-width": 14, "line-blur": 8 } },
      { id: "route", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": colors.route, "line-width": 3 } },
    ],
  };
}

export const position = (station: Station | TrainPosition): Point => [station.lon, station.lat];

export function lineData(paths: Point[][]): FeatureCollection<LineString> {
  return { type: "FeatureCollection", features: paths.filter(path => path.length >= 2).map(coordinates => ({
    type: "Feature", properties: {}, geometry: { type: "LineString", coordinates },
  })) };
}

export function routePoints(names: string[], stations: Station[]) {
  const byName = new Map(stations.map(station => [station.name, position(station)]));
  return names.flatMap(name => {
    const coordinates = byName.get(name);
    return coordinates ? [coordinates] : [];
  });
}

export function partialRoute(points: Point[], progress: number) {
  const index = (points.length - 1) * progress;
  const whole = Math.floor(index);
  const a = points[whole], b = points[whole + 1];
  return b ? [...points.slice(0, whole + 1), interpolate(a, b, index - whole)] : points;
}

export function interpolate(a: Point, b: Point, progress: number): Point {
  return [a[0] + (b[0] - a[0]) * progress, a[1] + (b[1] - a[1]) * progress];
}
