# Abdullah Hukum (LRT Kelana Jaya Line, KJ17) and the link bridge to KL Eco City

Built on 25 December 2026 by B3. Code: `src/stations/abdullahhukum.js`, the entry `abdullahhukum` in `shared/stations.js`, the test
`tests/abdullahhukum.test.js`. What the shared code still has to do: [docs/handover/abdullahhukum.md](../handover/abdullahhukum.md).

**The code is KJ17.** The brief said KJ18; in the data (`transit.bin`) and on the line map KJ17 is Abdullah Hukum and KJ18 is Kerinchi.

**No KTM.** The real way from the platform to Mid Valley also passes the KTM building (KD01 Abdullah Hukum) beside the hall. It is not
built, and no board names it.

Photos, videos and map data were only looked at. Nothing of them is in the game or in the repository. All boards are painted by us,
in plain letters. Marks: **[R]** read off a picture by eye, **[G]** a guess, **[OSM]** from OpenStreetMap. "Weak" is the level "low" and "lowest".

## Sources

| Short | What | Date of the picture |
| --- | --- | --- |
| SV | Google Street View: from the ramp of the NPE and E10 (the whole west front, February 2024), Jalan Bangsar at the foot of the stairs, the NW footbridge, the end of the bridge at KL Eco City | February 2024, August 2025; older: October 2021; spheres of the platform area (February 2020) and the concourse (June 2020) |
| V | Video "Abdullah Hukum LRT to Mid Valley Megamall: Walking Guide" (Jalan Jalan MRT), `WwJPFW_wvmU`, 6:24. Platform at 0:01, louvre wall at 0:07, stairs at 0:09, concourse at 0:48 to 1:12, the glass bridge from 1:24 | October 2026 |
| OSM | OpenStreetMap through Overpass: the building (way 24375069), the two entrances of the LRT, the footbridges (610108966, 791277477, 745283701 and others), bus stops | 25 December 2026 |
| Map | The map of the game (`public/data`) and the lines in `shared/stations.js` | as in the repository |

## The station

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Place and direction | OSM, Map | The station lies at the data point of KJ17 (rails 43.8 m above the sea, about 10 m over Jalan Bangsar), side platforms, two tracks between. The front with the stairs is on the west, the side of Jalan Bangsar | The real building is 95 m long [OSM]; the game's platforms are 72 m |
| Columns | SV, V | Square columns of blue steel, a cream foot, a cream beam over each pair, 12 m apart as the data has them | Shape of the heads [R] |
| Front on the street side | SV (2024, 2025), V 0:07 | Bays of 6 m: cream bands below and above, grey louvres between blue posts, every fourth bay filled with a red panel, a blue band along the top; a blue board with the name in white on the white bay in the middle, code KJ17 in the colour of the line | The rhythm of the bays is read off two pictures [R]. The sizes of the louvre groups [G] |
| Roof of the platforms | SV, V 0:01 | A silver ribbed roof, low at the outer edge and high over the track (3.55 m and 4.9 m over the rails [R]), blue steel frames every 6 m with slanting rafters, a pale underside, long lamps, a dark fascia | The slope and the overhang [G]. The real platform has a green fence between it and the track (V 0:01): the game has none |
| Under the platforms | SV 2024 | Ground floor open, blue columns, a cream underside | The real ground floor has a low silver ribbed canopy along the front and parking [SV]: not built |
| Exits A and B | OSM, SV | Both on the side of Jalan Bangsar. A at 16 m (OSM has 12.8: the game moves a door behind the stairs to the platform), B at 45.6 m beyond the hall, reached by a gallery. Covered stairs along the front, going down to the south, with white balustrades, and the usual red board of the game at the foot | The stairs have the usual shape and roof of the game. The real ones have a wide white canopy over escalators at about 13 m [SV 2025], not built |
| The ticket hall | SV 2020, V 0:48 to 1:12, OSM | 95 m long, as the building [OSM]: grey tiles, yellow guide strips from the gates to the stairs, round red columns, a kiosk for doughnuts and coffee, the counter of a motorbike park, two shops with their shutters down, escalators, gates, boards "Link bridge" at the east door | The length is from the map. **Where all the things stand is a guess [G]**, and so are their sizes, their number and where the middle of the building lies (taken as the middle of the platforms). The names on the boards are ours. The front outside is as long as the hall, in the same bays; beyond the ends of the platforms it has a flat roof, which the real one may not have. Issue 36 |
| The footbridge from the north-west | OSM (610108966), SV | The map has it at 10.8 m, running down to exit B. The steps end at the top of exit B, as high as the hall (5 m) | The real one is covered, with a blue steel truss and tall concrete piers [SV]. The game draws it in concrete, the way of the world, without a roof |
| Bus stops | OSM | Two shelters at the OSM places on Jalan Bangsar, the boards "LRT Abdullah Hukum", the post of Rapid KL | The third stop (route 780) is not built |

## The link bridge to KL Eco City

The bridge starts at the east door of the hall (18.4 m along the platforms) and runs about 275 m to the east, to KL Eco City. The map lacks it.
The points are those of OpenStreetMap [OSM]; the heights are in `links` in `shared/stations.js`.

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Line | OSM (745283701, 249 m) | The line, within a few metres [OSM] | **Heights.** The game has the hall floor 6.5 m over the street at the door, a flight of steps down 3.4 m, and then the floor rises from 4.1 m to 7.6 m over the bank of the river where the map has steps up to the bridge (7.1 m [Map]), and goes down to 3.5 m at KL Eco City. Except at the steps, all are estimates [G] |
| Cross-section | V 1:24 to 1:50, SV | 3.2 m wide, dark grey panels under glass, dark posts, a copper-coloured ceiling with long lamps, a pale ribbed silver roof | The real roof has diagonal V-braces and a wooden-looking ceiling [V 1:48]. Colours are read off [R] |
| Piers | SV | Nine round concrete piers with a cap across, only where the map has no road, path, house or water within 1 m (a test checks it) | The longest span is 78 m, over the roads. **How the real one is held up there is not known** |
| End | V, SV | A wall of dark panels with two glass doors and the board "KL Eco City / The Gardens and Mid Valley: through the building" | The real bridge goes on as an indoor corridor (144 m) and a second bridge (76 m) to The Gardens and Mid Valley. **Not built:** the game ends at the glass doors |
| The slab of the map | Map | The 0.7 m slab that the map has at the east end is taken out (`hide`) | |

## Triangles and levels

With the long hall (issue 36) the station itself (not counting `far` and `near`) has 12,888 triangles, 10,488 on weak devices (before:
10,162 and 9,490). A column of the viaduct 39 m from the middle is taken out, because it would stand in the hall.


`far` (the bridge with its piers): 5,788 triangles, 2,824 on weak devices. `near` (two bus stops): 276 and 138. The shell of the
station is built by the world and not counted here. On the levels "low" and "lowest" there are fewer posts on the bridge and on the
facade, and the second bus stop is gone.

## What was checked, and what was not

Checked:

- The tests: the walk from both exits to both platforms and back with the guide, the exits against OpenStreetMap, the bridge (its lines, its height
  at the door, its slopes, its piers clear of roads, paths, houses and water, room under it over a road).
- The game, on "auto" (it was "medium" on this Mac) and on "lowest": the front from Jalan Bangsar, both platforms, the hall, the bridge inside and from outside and its end, by day
  and by night.
- Somebody walked the whole bridge in the game on "lowest", from the hall door to the glass doors: 25 pieces, no fall, no stop.

**Not checked:** on a real phone; on the levels "high" and "low"; a train arriving at the platforms; the guide on the bridge (it only leads to the
exits). **Not known:** the names of the exits (the LRT has no letters for them on the boards seen, so the game's A and B are its own); the real
heights of the bridge; what holds up the long span over the roads; the inside of the bridge's end. The covered walkway along Jalan Bangsar (a barrel
roof in silver [SV 2025]) is not built, because its place is not known.
