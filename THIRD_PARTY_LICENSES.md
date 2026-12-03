# Third-party licences

Nika is licensed under GPL-2.0 (treated as GPL-2.0-only). This file lists what the frontend ships or
depends on, and every font and asset added by the „Нишка“ redesign. All illustrations, the logo mark,
the network field, icons and screenshots are our own work.

## Runtime dependencies (frontend)

| Package | Licence | Note |
|---|---|---|
| next | MIT | |
| react, react-dom | MIT | |
| motion | MIT | animation |
| maplibre-gl | BSD-3-Clause | map |
| lucide-react | ISC | icons |
| qrcode.react | ISC | ticket QR |
| @zxing/browser | MIT | QR scanner wrapper |
| @fontsource-variable/geologica | OFL-1.1 | UI and display typeface (added by „Нишка“) |
| @fontsource-variable/jetbrains-mono | OFL-1.1 | codes and train numbers |

## Flagged for review (not changed)

| Package | Licence | Why it is here |
|---|---|---|
| @zxing/library | Apache-2.0 | pulled in by @zxing/browser; the QR decoder on `/scanner` |
| @swc/helpers | Apache-2.0 | pulled in by next; part of every Next.js client bundle |
| sharp, @img/* | Apache-2.0 / LGPL-3.0-or-later | optional server image optimiser of next; not used by Nika |
| @zxing/text-encoding | Unlicense OR Apache-2.0 | used under the Unlicense option |
| @maplibre/mlt | MIT OR Apache-2.0 | used under the MIT option |

Apache-2.0 is not compatible with GPL-2.0-only. These come from the existing stack; deciding how to
handle them (a licence exception, "or later", or a replacement decoder) is Alex's call.

## Development-only (not distributed)

typescript (Apache-2.0), @playwright/test (Apache-2.0), eslint (MIT), eslint-config-next (MIT),
@types/* (MIT), and the specimen-only fonts @fontsource-variable/onest, golos-text, inter-tight,
unbounded (OFL-1.1) used by `/dev/type`.

## Map data

Natural Earth (public domain) and © OpenStreetMap contributors (ODbL) for the Bulgaria geometry;
Mapzen/AWS terrain tiles for 3D relief, credited on the map.
