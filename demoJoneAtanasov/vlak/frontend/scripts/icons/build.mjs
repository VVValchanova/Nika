// Builds PWA icons, favicon, apple-touch icon, OG image and the map train marker from our own SVG sources.
// Run: node scripts/icons/build.mjs (uses sharp, a local build tool; nothing here ships as code).
import sharp from "sharp";
import { copyFileSync, readFileSync } from "node:fs";
const dir = new URL(".", import.meta.url), pub = new URL("../../public/", import.meta.url);
const mark = readFileSync(new URL("mark.svg", dir));
for (const size of [192, 512]) await sharp(mark).resize(size, size).png().toFile(new URL(`icon-${size}.png`, pub).pathname.slice(1));
await sharp(mark).resize(180, 180).png().toFile(new URL("apple-touch-icon.png", pub).pathname.slice(1));
await sharp(mark).resize(48, 48).png().toFile(new URL("favicon.png", pub).pathname.slice(1));
copyFileSync(new URL("train-marker.svg", dir), new URL("map/train-marker.svg", pub));
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#0B0D2B"/>
<radialGradient id="h" cx=".5" cy="1.1" r=".7"><stop offset="0" stop-color="#7CC4D8" stop-opacity=".35"/><stop offset="1" stop-color="#0B0D2B" stop-opacity="0"/></radialGradient>
<rect width="1200" height="630" fill="url(#h)"/>
<linearGradient id="t" x1="0" x2="1"><stop offset="0" stop-color="#DDF2F0"/><stop offset=".5" stop-color="#7CC4D8"/><stop offset="1" stop-color="#5B7FC0"/></linearGradient>
<path d="M80 470 C300 470 360 300 600 300 S900 160 1120 160" fill="none" stroke="url(#t)" stroke-width="6" stroke-linecap="round"/>
<circle cx="80" cy="470" r="14" fill="#EEF8F7"/><circle cx="1120" cy="160" r="14" fill="#EEF8F7"/>
<text x="80" y="170" font-family="Geologica, Arial, sans-serif" font-size="88" font-weight="300" fill="#EEF8F7" letter-spacing="-3">Следваща спирка:</text>
<text x="80" y="265" font-family="Geologica, Arial, sans-serif" font-size="88" font-weight="700" fill="#7CC4D8" letter-spacing="-3">навсякъде.</text>
<text x="80" y="570" font-family="Geologica, Arial, sans-serif" font-size="36" font-weight="600" fill="#A9C3CF">Nika · влаковете на България</text></svg>`;
await sharp(Buffer.from(og)).png().toFile(new URL("og.png", pub).pathname.slice(1));
