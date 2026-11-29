# Map data

The locally bundled country boundaries cover Bulgaria and the surrounding region using [Natural Earth Admin 0 at 1:50m](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/). Country geometry is kept in WGS84, with only the country name retained as a feature property.

The station catalog uses WGS84 coordinates for the railway facilities. Sofia, Plovdiv, Varna, Burgas and Ruse come from their station articles in Wikimedia. Pleven, Sliven, Stara Zagora and Gorna Oryahovitsa use OpenStreetMap station nodes [8358647025](https://www.openstreetmap.org/node/8358647025), [14055863804](https://www.openstreetmap.org/node/14055863804), [13254223967](https://www.openstreetmap.org/node/13254223967) and [11132878331](https://www.openstreetmap.org/node/11132878331). The map displays attribution and does not use OpenStreetMap tiles.

Nika's demo radar uses timetabled station sequences and simulated vehicle positions. The station connections are schematic and labeled accordingly.

The radar page links to the [official BDZ radar](https://radar.bdz.bg/bg). The optional in-app view reads GTFS Realtime vehicle positions supplied by BDZ through the [Bulgarian National Access Point](https://sipbg.gov.bg/bgnap/portal/en/catalog/710c84db-9f73-46b2-9731-d0df793a6133). It displays attribution and the source timestamp. It does not use BDZ map tiles, logos or interface assets.

The catalog offers a successful protobuf download but did not show a reuse licence during verification. Keep the in-app feed disabled until you have confirmed the publisher's reuse conditions. Set `BDZ_VEHICLE_FEED_URL` to the approved HTTPS GTFS Realtime Vehicle Positions endpoint and `BDZ_FEED_TERMS_URL` to its reuse terms. The map shows unavailable or stale feeds separately from demo positions. It omits delay and stop information when the vehicle feed does not provide them.

3D uses [Mapzen Terrain Tiles from the AWS Registry of Open Data](https://registry.opendata.aws/terrain-tiles/), encoded in Terrarium format. MapLibre renders the elevation mesh at 1.6× vertical scale for legibility. The vector boundaries, station points and routes remain available in 2D when the requested elevation tiles or WebGL are unavailable.
