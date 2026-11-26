import { copyFile, mkdir } from "node:fs/promises";

const distribution = new URL("../node_modules/maplibre-gl/dist/", import.meta.url);
const publicRuntime = new URL("../public/map/runtime/", import.meta.url);
const assets = ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"];

await mkdir(publicRuntime, { recursive: true });
await Promise.all(assets.map(asset => copyFile(new URL(asset, distribution), new URL(asset, publicRuntime))));
