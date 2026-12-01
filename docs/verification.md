# Verification

## Redesign verification

- Chromium checks the light and dark themes in both 2D and 3D at 390 and 1440 pixels, using the actual DEM source. Opening a course identifies its intermediate stations, and mode changes retain the route and camera scale.
- A rejected elevation request returns to 2D. A separate radar test selects a train from the map and the list and checks the mobile details sheet.
- The passenger test follows all four checkout steps, opens the static boarding-pass QR dialog, decodes its image through a synthetic camera, and confirms use as a conductor.
- Responsive navigation is checked at 390, 768 and 1440 pixels. The PWA manifest and offline behavior are checked in Chromium. Native installation and scanning between physical phones over HTTPS were unavailable in this environment.

## Automated checks

- FastAPI integration tests use PostgreSQL and a controlled clock for ticket validity.
- Playwright runs against the production Compose build. It registers and signs in a passenger, buys a test ticket, renders its QR, feeds that image through a simulated rear camera, and verifies and consumes the ticket as a conductor.
- Playwright exercises camera permission failure, manually entered codes, connectivity failure, tablet, mobile and desktop navigation, keyboard focus and the offline service worker.

## Shared seat selection

- The PostgreSQL test sends two simultaneous requests from separate login sessions of the same passenger. It expects one success and one HTTP 409, then checks that the paid seat has a single allocation per section. The tests also cover expiry, release, the same seat on different dates or non-overlapping sections, and first-class seats for multiple passengers on a transfer.
- The Playwright test signs into one account in two separate Chromium contexts. The laptop uses a keyboard and the mobile context uses touch. The test checks the dark layout at 360 px and light layout at 390 px, automatic refresh, a click against stale availability, connectivity loss and retry, and the seat number on the issued ticket.
- To exercise the Windows host's LAN binding as well, run Playwright with `NIKA_TEST_BASE_URL=http://localhost:13000` and `NIKA_TEST_LAN_URL` set to the laptop's Wi-Fi IPv4 address with port 13000. This still emulates a phone. To verify a physical phone, follow [the two-device demo](../README.md#демо-на-места-от-лаптоп-и-телефон).

## Physical camera acceptance

Requires two devices and a trusted HTTPS address. Use the same server for both.

1. Sign in as an administrator and add a demonstration schedule with a departure roughly 10 minutes in the future. Keep the same time zone and date as the displayed course.
2. On the passenger device, buy a ticket for that course, open My Tickets and increase screen brightness.
3. On a physical phone, sign in as a conductor, open Scanner and enter the course date and number from the ticket.
4. Allow the camera and scan the passenger's screen. Verify the valid result, confirm use, and scan again to verify the already used result.
5. Repeat with camera permission blocked and verify the manual code field. Disconnect the phone and verify the unavailable state.
6. Record the phone model, OS, browser, HTTPS address and pass or fail. A generated video stream exercises QR decoding while physical-camera acceptance remains a separate check.

## Sample data

PostgreSQL stores the seeded recurring schedules plus accounts, orders, tickets, inspections, articles and reports. Stations, timetable inputs and radar positions are illustrative. Test payment never asks for payment information. The existing assistant optionally uses Anthropic when configured. The public transport application remains usable with its local answer rules.

## Home image

The [home image](../demoJoneAtanasov/vlak/frontend/public/train.jpg) was created with built-in ImageGen and resized for the app. Generation prompt follows.

> Wide cinematic photorealistic railway photograph for a Bulgarian passenger rail web app hero banner. A commuter passenger electric locomotive in subdued red and cream is waiting at a modernized but understated Bulgarian station platform in crisp daylight. Train front on right third facing camera at a slight diagonal, train tracks diagonally into distance, left third is shaded darker station platform architecture suitable for overlaid white UI heading. Desaturated cool navy and steel tones with honest documentary railway photography, no logos or legible writing, no people close to camera, no typography, panorama aspect approximately 3:1.
