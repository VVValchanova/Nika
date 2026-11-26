# Map data

The locally bundled country boundaries cover Bulgaria and the surrounding region using [Natural Earth Admin 0 at 1:50m](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/). Country geometry is kept in WGS84, with only the country name retained as a feature property.

The station catalog uses WGS84 coordinates for the railway facilities. Sofia, Plovdiv, Varna, Burgas and Ruse come from their station articles in Wikimedia. Pleven, Sliven, Stara Zagora and Gorna Oryahovitsa use OpenStreetMap station nodes [8358647025](https://www.openstreetmap.org/node/8358647025), [14055863804](https://www.openstreetmap.org/node/14055863804), [13254223967](https://www.openstreetmap.org/node/13254223967) and [11132878331](https://www.openstreetmap.org/node/11132878331). The map displays attribution and does not use OpenStreetMap tiles.

Rail+ has timetabled station sequences and demonstration vehicle positions. The station connections are schematic and labeled accordingly.

3D uses [Mapzen Terrain Tiles from the AWS Registry of Open Data](https://registry.opendata.aws/terrain-tiles/), encoded in Terrarium format. MapLibre renders the elevation mesh at 1.6× vertical scale for legibility. The vector boundaries, station points and routes remain available in 2D when the requested elevation tiles or WebGL are unavailable.
