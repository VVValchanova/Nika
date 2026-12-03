# Why we chose — „Нишка“

Short answers Alex can give a jury. Each decision has the alternative we rejected.

## `motion` instead of GSAP or CSS only
`motion` (MIT) is already a dependency and speaks React: enter/exit, shared layout (the nav thread,
the dock thread, the trip island) and springs in a few lines. GSAP adds a second animation model and
its own licence terms. Plain CSS stays where it is enough (page fade, shimmer, flaps, spinners).

## Raw WebGL2 instead of Three.js
The network field draws only lines and dots. Each track segment is a thin strip; the fragment shader
turns the pixel's distance to the track into light, and a moving bright spot along the track is the
train pulse. That is about 60 lines of shader and needs no scene graph, so Three.js (≈150 kB) would
add weight without adding anything we use. If WebGL2 is missing, the device is low-end
(`hardwareConcurrency ≤ 4` or `deviceMemory ≤ 4`) or the context is lost, the same geometry is drawn
as a static SVG (`NetworkStatic`).

## Glass with a light source instead of the flat look
Flat near-black panels with 1 px borders made every earlier version look like a template. Every raised
surface now has one light source: a 1 px inner top highlight plus a long soft shadow and a slightly
lighter top in its fill. Glass without that highlight looks cheap, so the highlight is a token
(`--highlight`), not a per-component choice.

## Geologica, with Bulgarian letterforms only in display type
We rendered „Следваща спирка: Пловдив, перон 3, коловоз 5 — 08:10“ and „Жълта линия ѝ дължи“ in
Geologica, Onest, Golos Text, Inter Tight and Unbounded at 16 px and 96 px on a 360 px screen
(`/dev/type`, screenshot `docs/redesign-nishka/type-specimen-360.webp`).

- Only **Geologica** and **Unbounded** switch to true Bulgarian shapes (д, л, в, ж, т) with `locl`.
  Onest, Golos Text and Inter Tight render Russian shapes either way.
- Unbounded is a wide display face only; Geologica works from 13 px to 120 px, so one family covers
  everything (OFL-1.1, self-hosted through `@fontsource-variable/geologica`).
- At 15–17 px the Bulgarian т (looks like *m*) and д (looks like *g*) slowed reading in our test
  screenshots („Билеmu“, „Вхog“). For a grandparent on a cheap phone, legibility wins: body and UI
  text use the standard Cyrillic shapes (`"locl" 0`), and display headlines use Bulgarian forms
  (`.display-bg`, hero, section and page headings). That gives the product its Bulgarian voice
  where it is large and calm, and keeps every button and label instantly readable.
- JetBrains Mono (OFL) only for ticket codes and train numbers like `L1f-08:10`.

## „От“ / „До“ stay native `<select>` elements
A custom combobox would look the same but break `selectOption` in the browser tests and the built-in
type-to-jump behaviour that screen-reader and keyboard users rely on. We draw the large field and the
thread end-point marker around a real `<select>`; recent stations and popular stations come first.

## Why we studied paid libraries but wrote our own components
The jury scores "original components and design", and GetLayers, Animmaster and Skiper's premium
tier do not allow copying. We looked at what they do well (cinematic stage, split-flap boards,
dynamic island, spotlight nav) and built our own versions around one idea, the thread, from our
own data. No code, prompts or assets were copied.

## GPL-2.0-only compatibility
The repo licence is GPL-2.0 without "or later". Apache-2.0 code is not compatible with GPL-2.0-only,
so new code and assets must be MIT, ISC, BSD, zlib, CC0, OFL (fonts) or our own. Existing transitive
Apache-2.0 packages are listed in `THIRD_PARTY_LICENSES.md` and flagged for Alex, not changed silently.
