# Masjid Jamek from outside (LRT KJ13, AG7, SP7)

Looked up and built on 25 December 2026, branch `place-masjid-jamek` (session B4, job H2). The rooms, the signs and the walk between the stations
belong to session C: [docs/handover/masjidjamek.md](../handover/masjidjamek.md). This page is about what one sees from the street: the long white
building with the arches, the brick ground in front of it, and the floor of the mosque courtyard. What was not built is listed, with the reason.

How it was looked up: Google Street View in Chrome (no sign-in), the satellite view of Google Maps, and OpenStreetMap (Overpass, 25 December 2026).
Pictures were only looked at. Nothing of them is in the game or in the repository, and names are plain letters. Nothing was seen on the spot. Where
a picture gives no answer, this page says **not known**. Heights are read off a picture by eye (**[R]**) unless it says more.

Files: `src/stations/masjidjamek.js` (the building and the ground), the entry `masjidjamek` in `shared/stations.js`, the courtyard floor in
`src/landmarks/jamek.js`, the test `tests/masjidjamek-outside.test.js`. Notes for the next person: [docs/handover/masjidjamek-outside.md](../handover/masjidjamek-outside.md).

## Sources

| Short | What | Date of the picture |
| --- | --- | --- |
| SV-A | Street View, official, inside the courtyard of the mosque (world −1747.7, 1006.4): the floor, the arcades, the brick bands | December 2017 |
| SV-B | Street View, official, on Jalan Tun Perak (world −1711, 916), looking west (268°): the plaza, its brick, the low wall, the bollards | April 2024 |
| SV-C | Street View, a visitor's photosphere that stands south of the building and looks at its south face. **The position of the picture is not exact**; the picture is. | November 2025 |
| SV-D | Street View of the entrances on both sides of the street (the six places in the table "Entrances") | June and April 2024 |
| SV-E | Street View, three more photospheres (inside the prayer hall, in the river channel, at the gate): the position of each was wrong, so they were used only to see how things look | April 2016, September 2018, July 2020 |
| Sat | The satellite view of Google Maps, north up. The date of the picture is not shown. | looked at on 25 December 2026 |
| OSM | OpenStreetMap: building 581467276, pedestrian area 1320760074, the entrance nodes, the footways | 25 December 2026 |
| Map | The map of the game (`public/data`) | as in the repository |

World and map: lat = 3.1579 − z / 110574, lon = 101.7116 + x / 111151.

## The building with the arches

OSM has this building (way 581467276) without a height and without a use. So the game drew a 16 m high house of shops on it, with made-up shop
names. In reality it is a long low building with arches. The house is hidden (`hide` of the site `masjidjamek`) and the real one is built new.
What it is used for is **not known**: the photo SV-C shows boards of an exhibition about the mosque before it.

| Part | Source | Matches | Still differs / not known |
| --- | --- | --- | --- |
| Place and size | OSM, Sat | The outline of OSM: 35 m along the front (east-south-east), 13.6 m deep, closed on all sides, nobody walks through it. | The small notch at the north-west corner is left out. |
| Height | SV-C | About 8.3 m from the floor to the top of the low wall on the roof, spikes 0.5 m more. | **[R]** from one photo, ±1 m. The real height is **not known**. |
| South face (seen from the mosque) | SV-C | An open arcade of pointed arches with a white frame, red brick between them and a dark inside with a pale floor. Above it white plaster between dark green-grey bands that stand out of the wall, a thick cornice and a low wall with small white spikes. | The number of arches was not counted: the model has 16, 2.2 m apart. The real arches have cusps (little scallops). The model has three on each side of an arch on "medium" and "high", none on weak devices. The inside of the arcade was not seen. The colours are by eye. |
| North, east and west face | – | The same look, but as blind arches only 0.25 m deep. | **Not known.** No picture of these sides was found. In reality there may be doors and windows. |
| Roof | Sat | Flat, stepped, with a parapet. | What stands on the roof is **not known**. |
| Things before the south face | SV-C | – | **Not built:** the boards of the exhibition, the black iron fence with its pale stone posts, the black pots with palms. |

## The ground in front of it

The brick plaza north of the building (Jalan Tun Perak side), a strip on its south side and a strip at its east end. In the map this ground was
plain grey. In reality it is red-brown brick with thin white lines, up to the kerb of the street (SV-B, Sat).

| Part | Source | Matches | Still differs / not known |
| --- | --- | --- | --- |
| Colour and lines | SV-B, Sat | Dark red-brown, with white lines every 6 m (0.17 m wide, in squares of 3 m). It follows the ground and lies 8 cm above it. | The real brick is laid in a herringbone pattern: not drawn. The distance of the lines is by eye. The 3 m squares can be seen from near, as faint seams. |
| Place | OSM, Sat | The pedestrian area of OSM (1320760074), taken on to the building and to the footway; the strips along the south and east sides. | The edge towards the street is as the map has the kerb. Where exactly the brick stops in the west and south-west is **not known**. |
| Low blue-grey mosaic wall (about 1 m high, 12 m long near world −1723, 922) | SV-B | – | **Not built.** |
| Grey stone balls at the road edge, planters, benches | SV-B | – | **Not built.** The trees and palms of the map stay. |
| Gate posts (red brick, white bands, white tops, black iron gates) | SV-E (September 2018) | – | **Not built.** The place of that picture is not exact. |
| Large white sails over the plaza (a 3 × 3 array of squares, 14 to 23 m wide, middle near −1742, 916, axes with the building) | Sat | – | **Not built.** Seen from above only. SV-B (April 2024) shows no sails there: they may be new, closed or temporary. Size, height and place are by eye (±5 m). Web search found nothing. |

8 cm above the ground, because the road material pulls the footpaths of the map towards the camera (`roadMaterial` in `src/world/materials.js`).
Lower paving lost against them when it was seen from 20 m up and 40 m away. Whoever walks on it has the feet 8 cm in the brick: nobody sees it in
the first-person view.

## The courtyard of the mosque (the landmark `jamek`)

| Part | Source | Matches | Still differs / not known |
| --- | --- | --- | --- |
| Floor of the courtyard | SV-A | Dark grey tiles with bands of red brick edged in white stone. The game had pale marble with painted prayer mats: that was wrong, and it is changed (shader of the landmark, no new triangles). | The pattern of the bands is by eye. The colours are by eye. |
| Floor of the prayer hall | SV-E (April 2016) | White marble, as before. | The inside of the hall is not made for walking. |
| The rest of the mosque | SV-A, SV-E | Banded red and white brick, three onion domes, scalloped arcades, two banded minarets. Looked at from the east gate and from above: it matches. | The landmark has 44,331 of 45,000 triangles. There is no room left for more details in it. |

## The six entrances

Built on 27 December 2026 (issue 45) in `src/stations/masjidjamek/entrances.js`, after the words of the table below. No picture could be opened then,
so every size and colour is by eye. All six lead down to the Kelana Jaya Line. Their places are in `SITES` in `shared/stations.js`.

| Game | Place | What the pictures show (SV-D) | In the game |
| --- | --- | --- | --- |
| A | OSM node (−1631.8, 880.9), June 2024 | Stairs in the foot of a grey concrete building with a blue band. A tiger painting stands on the left. | As said. The painting is our own tiger head, not a copy. |
| B | OSM ref B (−1660.0, 917.9) | A covered stair beside the concrete columns of the viaduct. | A metal roof on thin steel posts. No columns of its own added. |
| C | OSM node (−1680.0, 865.6), "Jalan Melayu" | A tall grey wall with cladding, with a ramp and stairs. | The wall on the right, a ramp with a rail on the left. Nobody walks on the ramp. |
| D | OSM node (−1703.3, 940.4) | Stairs under a big curved glass roof with red steel rails and palms. | As said. |
| E | OSM node (−1687.7, 906.8), the main entrance | A low flat canopy with a gold-brown edge, round deep-blue columns, a big blue name plate. | As said. It stands 2 m west of the node, or it would be in the plaza. |
| F | OSM ref C (−1678.6, 970.3), April 2024 | Under the big sloped concrete canopy on the south side of the raised station, with blue columns. | A sloped slab on four blue columns. 4 m west south west of the node: at the node the stairs of the footbridge of the map came down (gone since 28 December 2026, see below). The door faces the small plaza, as the steps of the map come. |

A real escalator at any of them is **not known**, so there is none. In reality F may belong to the raised station: in the game it leads to the Kelana
Jaya Line as the others do.

## The raised station, the river side: looked at, not built

Which letter is on which real door is **not known**: the letters of OSM and of the game do not agree (the C of OSM is F in the game). The real doors
are not measured: places are those of OSM.

| Part | Source | What the pictures show | In the game |
| --- | --- | --- | --- |
| Raised station AG7 / SP7 | SV-D, Sat | A roof of curved steel ribs over the side platforms. A grey concrete box with a big sloped canopy at the north entrance. A steel footbridge with a glass roof over Jalan Melaka. | The default raised station with the plaza of session C (silver panels, blue columns). The pieces of footbridges that the map had here ended in the air, because the station of the game has its own hall and stairs in their place. They are gone since 28 December 2026 (`drop` in `shared/stations.js`). **The real footbridge over Jalan Melaka is not built.** |
| Name signs | SV-D | Blue plates with the name in white. | Other signs. **Not changed.** |
| The river side: the promenade along the rivers and the white umbrellas on it | SV-E (July 2020) | White umbrella roofs on a stone promenade. | **Not built.** Only one old picture. |
| "River of Life" at the meeting of the rivers (water, lights, fountain) | – | – | **Not looked up in this round and not built.** |
| Oriental Building (−1646.8, 939.1) | – | – | The map's block with made-up shops. The real look is **not known**. |

## What was checked in the game

- By day on "lowest" and on "high", by night on "high": the building from the north-east plaza, from the south-east corner, from the south side
  along the arcade (at eye height), from the mosque courtyard, from 20 m up over the courtyard, and the paving next to the station plaza of C.
- Two walks with the guide in the game, with the finished `shared-code` in: Pasar Seni to Bandaraya (it changes from KJ13 to AG7: platform,
  escalator, gates, the passage under the street, stairs, platform 1; 26 seconds at a run) and Pasar Seni to the mosque (out by exit D, over the new
  ground, to the mosque gate; 9 seconds). The arrows lie above the brick, and nobody got stuck.
- `npm test`: 384 pass. `npm run build` works. The test of this place: `tests/masjidjamek-outside.test.js` (the house of the map is hidden and
  nothing else, the building is closed and no path goes through it, the paving lies 8 to 11 cm above the ground). `tests/stations.test.js` has the
  limits of triangles: far 6,573 (2,726 on weak devices), near 344 (0 on weak devices).

**Not checked:** `npm run check:devices`, a real phone, Safari, Firefox, a simple graphics chip. The west face of the building at night. The
look of the arcade from inside (no picture of it was found).
