import type { Map, MapSourceDataEvent, RasterDEMSourceSpecification, ErrorEvent } from "maplibre-gl";
import type { Palette } from "../components/theme";

const sourceId = "elevation";
const tileUrl = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
const reliefId = "elevation-shade";
const raster: RasterDEMSourceSpecification = {
  type: "raster-dem", tiles: [tileUrl], encoding: "terrarium", tileSize: 256, minzoom: 4, maxzoom: 13,
};
const exaggeration = 1.6;

export function paintRelief(map: Map, palette: Palette) {
  if (!map.getLayer(reliefId)) return;
  map.setPaintProperty(reliefId, "hillshade-shadow-color", palette === "dark" ? "#020305" : "#7C8190");
  map.setPaintProperty(reliefId, "hillshade-highlight-color", palette === "dark" ? "#2A3140" : "#FFFFFF");
  map.setPaintProperty(reliefId, "hillshade-accent-color", palette === "dark" ? "#0D0F13" : "#9AA0AC");
}

export function enableRelief(map: Map, reduce: boolean, onReady: () => void, onFailure: () => void) {
  let ready = false;
  let cancelled = false;
  const timeout = window.setTimeout(() => fail(), 12000);

  function fail() {
    if (cancelled) return;
    onFailure();
  }

  function sourceData(event: MapSourceDataEvent) {
    if (!ready && event.sourceId === sourceId && event.tile?.dem) reportLoaded();
  }

  function render() {
    const elevation = map.queryTerrainElevation(map.getCenter());
    if (elevation !== null && elevation !== 0) reportLoaded();
  }

  function reportLoaded() {
    if (ready || cancelled) return;
    ready = true;
    map.off("render", render);
    window.clearTimeout(timeout);
    onReady();
  }

  function sourceError(event: ErrorEvent) {
    if (("sourceId" in event && event.sourceId === sourceId) ||
        /elevation-tiles-prod|raster.?dem|terrain/i.test(event.error.message)) fail();
  }

  map.on("sourcedata", sourceData);
  map.on("render", render);
  map.on("error", sourceError);
  try {
    map.addSource(sourceId, raster);
    map.addLayer({
      id: reliefId, type: "hillshade", source: sourceId,
      paint: { "hillshade-exaggeration": .54, "hillshade-illumination-direction": 315 },
    }, "border");
    map.setTerrain({ source: sourceId, exaggeration });
    map.setMaxPitch(70);
    map.dragRotate.enable();
    map.touchZoomRotate.enableRotation();
    map.easeTo({ pitch: 52, duration: reduce ? 0 : 680 });
  } catch {
    fail();
  }

  return () => {
    cancelled = true;
    window.clearTimeout(timeout);
    map.off("sourcedata", sourceData);
    map.off("render", render);
    map.off("error", sourceError);
    if (!map.getStyle()) return;
    map.setTerrain(null);
    if (map.getLayer(reliefId)) map.removeLayer(reliefId);
    if (map.getSource(sourceId)) map.removeSource(sourceId);
  };
}

export function returnToFlat(map: Map, reduce: boolean) {
  map.dragRotate.disable();
  map.touchZoomRotate.disableRotation();
  const duration = reduce ? 0 : 520;
  map.easeTo({ pitch: 0, bearing: 0, duration });
  if (duration) map.once("moveend", () => { if (!map.getTerrain()) map.setMaxPitch(0); });
  else map.setMaxPitch(0);
}
