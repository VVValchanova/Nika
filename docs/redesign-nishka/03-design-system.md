# „Нишка“ · 03 — Design system

Living reference: `/dev/ui` (development builds), every primitive in every state, dark and light side by side.

## Files
- `app/styles/tokens.css` — all colours, type, radii, spacing, motion tokens. Dark „Нощ“ is `:root`;
  light „Ден“ is `[data-theme="light"]`. Theme scopes can be nested (used by `/dev/ui`).
- `app/styles/base.css` — reset, type scale, thread focus ring, form element defaults.
- `app/styles/primitives.css` — the components in `components/ui/`.
- `app/styles/motion.css` — keyframes and the reduced-motion contract.
- `app/styles/shell.css` — floating nav, dock, footer, assistant launcher and chat.
- `app/styles/home.css`, `map.css`, `content.css` — screen families (content.css is the interim
  layer for screens not yet rebuilt).

## Tokens in one breath
Ink background `#06070B` / station-stone `#F5F3EE`; raised surfaces are glass with a 1 px inner top
highlight and a long soft shadow; the thread gradient gold → coral → violet is brand-only (logo, the
selected route, one headline word, focus ring, progress, selected seat); status colours always come
with an icon and words; the boarding pass is paper `#F6F2E9` and ink in both themes.
`tests/tokens.spec.ts` fails the build if any text/surface pair drops below WCAG AA.

## Primitives (`components/ui/`)
Button · GlassPanel · Stage · Logo / LogoMark · NetworkField (WebGL2) · NetworkStatic (SVG) ·
StationField · SwapButton · DateField · Field / SelectField / TextArea · Segmented · Tabs · Toggle ·
Sheet · Toast · Tooltip · Kbd · StatusChip · Skeleton · EmptyState (empty / error) · ThreadSpinner ·
SplitFlap · NumberTicker · RouteThread (`.station-timeline`) · DepartureRow (`.result-action`) ·
SeatMap · BoardingPass (`.ticket-details`) · ScanVerdict · TripIsland · CommandPalette ·
FloatingNav („Основна навигация“) · Dock („Мобилна навигация“).

## The thread states
idle (faint network, pulses) · route (everything dims, the chosen route lights end to end) ·
delay (route turns amber, pulse slows) · valid (thread closes into a ring) · used / invalid
(thread snaps, ends recoil).
