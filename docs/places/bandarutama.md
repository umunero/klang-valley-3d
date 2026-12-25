# Bandar Utama (MRT Kajang Line, KG09) and its two covered links: to 1 Utama and to 1 Powerhouse

Built on 25 December 2026 by B3. Code: `src/stations/bandarutama.js`, the entry `bandarutama` in `shared/stations.js`, the test
`tests/bandarutama.test.js`. What the shared code still has to do: [docs/handover/bandarutama.md](../handover/bandarutama.md).

**No KTM.** Nothing of it is built or named on a board.

**The LRT 3 station is not built.** The data has a second station here, "Bandar Utama" (SA1, Shah Alam Line, the LRT 3 that is not open yet), at the
same hub. OpenStreetMap has its building (way 1041398065) 160 to 200 m north-west of the middle of the MRT hall and a building named "MRT - LRT Linkway"
(way 1187663713) between the two. The game has no file for SA1; the station stays as the data makes it.

Photos, videos and map data were only looked at. Nothing of them is in the game or in the repository. All boards are painted by us,
in plain letters. Marks: **[R]** read off a picture by eye, **[G]** a guess, **[OSM]** from OpenStreetMap. "Weak" is the level "low" and "lowest".

## Sources

| Short | What | Date of the picture |
| --- | --- | --- |
| SV | Google Street View: from the lane under the west side of the station (the underside, the piers, the covered walkway beside it), at 20 m along the platforms and 45 m out, and the towers beside the lane | July 2024 |
| V1 | A 4K walking video from the platform to 1 Utama (`WSdEz3NfUpM`): platform, escalators, concourse, the long corridor, the covered passage into the mall | 23 August 2026 |
| V2 | A guide video of the station (`D_0y6W22h0I`): platforms and concourse | 2023 |
| OSM | OpenStreetMap through Overpass: the two entrances, the passage (way 825111128, 223 m, bridge layer 2), 1 Utama E (way 825111129, retail, 4 levels), the covered walkway on the west side (825111127, 186 m), bus stops, the LRT 3 building | 25 December 2026 |
| P | paultan.org, "1 Utama link to Bandar Utama MRT station now open": a 35 m link bridge to 1 Utama; entrance A to 1 Powerhouse (feeder buses, park and ride), entrance B to One World Hotel, IBM, KPMG and the ground floor of 1 Utama | 1 February 2018 |
| Map | The map of the game (`public/data`) and the lines in `shared/stations.js` | as in the repository |

## The station

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Place and direction | OSM, Map | The station lies at the data point of KG09 (rails 55 m above the sea, about 10 m over the lane), side platforms, two tracks between. The lane side (west-south-west) has the covered links and the stairs. The other side faces the highway (the LDP) and has no way down | The length of the real platforms was not checked |
| Roof | SV, V1 | A vault over both platforms and the tracks, dark charcoal outside and pale inside | The size and the curve are those of the usual vault of the game, only the colours are new [R]. The real roof is a big dark grey vault [SV] |
| Side of the platforms | SV, V1 | A light blue girder along the edge (a box beam, painted steel blue), grey louvre panels above it, a grey coping, blue posts every 12 m, the green board "Bandar Utama KG09" on the beam | The height of the louvre wall (2.3 m) is read off [R]. The full-height platform doors of the real platforms (V1) are **not built** |
| Under the platforms | SV | Round grey concrete piers with a flared head under a beam, the light blue fascia over them, the covered walkway beside | The real glass-enclosed stair and escalator under the building on the west side at about 20 m [SV] is not built; the game's stairs are the two exits below |
| Exits A and B | OSM | Both on the lane side. **B** at 63.9 m along the platforms, 16.1 m out: the node of OpenStreetMap, where the link to 1 Utama begins. **A** at 53.4 m the other way, 6.8 m out: the head of the Parking Link Bridge (OSM way 544281861) to 1 Powerhouse. A gallery under the platforms leads to each, and a flight of stairs goes down to the lane | **OpenStreetMap has no stairs.** Its two entrances are the heads of the covered links. The game's guide only knows exits on the street, so it has the stairs too. OSM puts entrance A at the far end of the bridge, 105 m from the middle: too far for a gallery, so the game takes the head of the bridge |
| The ticket hall | V1, V2 | The usual hall of the game (42 m long): escalators, gates, boards "1 Utama" and "1 Powerhouse" at the two doors | **Differs most.** The real concourse is about 117 m long [OSM] with a grey and white striped floor, blue columns and a green "Way out" sign [V1], and a long corridor with a louvre wall to 1 Utama. Not built |
| Bus stops | OSM | Two shelters at the OSM places: the feeder stop at 1 Powerhouse (the board "1Powerhouse") and one on the main road (the board "MRT Bandar Utama"), the post of Rapid KL | Only the two stops that OSM has nearest. The bus hub of 1 Powerhouse itself (the roof, the bays) is **not built**. On weak devices the stop on the main road is gone |

## The link to 1 Utama (entrance B)

Starts at the door at the north end of the hall (18.4 m from the middle), runs 70 m, level with the hall floor (49.57 m above the sea, 9.9 to 10.7 m over
the ground), and ends at the south-east end wall of 1 Utama E. The map lacks it. Points and heights are in `links` in `shared/stations.js`.

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Line | OSM (the passage, 825111128), V1, P | The way from the hall to the mall at the level of the hall, over the lane and the car park, to the end of 1 Utama E | **Length.** P says the link bridge is 35 m. The game's hall is 42 m long, so its door is at 18 m and not at 64 m (entrance B), and the bridge is 70 m. **Heights** are [G]: only the level of the hall and the ground are known |
| Cross-section | SV, V1 | 3.2 m wide, dark louvre panels under glass, dark posts every 2.6 m, diagonal bracing under the floor, a white ceiling with long lamps, a silver ribbed roof | Colours and the ribbing are read off [R]. The real roof has a flatter shape [R] |
| Piers | SV | Two round concrete piers with a cap across (at 46 m and 68 m), only where the map has no road or path within 0.3 m and no house or water within 0.5 m (a test checks it) | The longest span is 46 m. **How the real bridge is held up is not known** |
| End | V1, OSM | A wall of dark panels with two glass doors and the board "1 Utama / Link bridge · One World Hotel" before it; it meets the end wall of the block of the map | The real link goes on as a covered passage along the building (OSM: 223 m) into the mall. **Not built:** the game's 1 Utama E is a solid block of 22 m, drawn by the world, without rooms |

## The link to 1 Powerhouse (entrance A)

Starts at the door at the south end of the hall (18.4 m from the middle the other way), runs 100 m and goes down 3.5 m (49.57 m to 46.07 m above the sea, at most 3.6 %), to the car
park of 1 Powerhouse (the park and ride, the feeder buses). It takes the place of the map's raised footway (5.8 m) between the station and the car park, the "Parking Link Bridge" (OSM way 544281861), which is in `drop`.

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Line | OSM, Map, P | The end at the car park, 5.8 m over the ground as the map has it; the line within a few metres of the map's footway | **Heights in the middle** are [G]. The map's footway did not start at the hall |
| Cross-section | as above | as above | as above |
| Piers | SV | Two piers (at 46 m and 84 m); the last span is 16 m | The real bridge goes into the car park through a wall [V1]: the game ends it at the wall of the car park building of the map (a test checks that it touches it) |
| End | OSM | A wall of dark panels with two glass doors and the board "1 Powerhouse / Feeder buses · Park & ride" | The car park has no inside in the game |

The covered walkway along the west side (OSM way 825111127, 186 m) is **not** replaced: the world has it as an ordinary raised footway at
5.8 m, and the new links pass over it or beside it. It has no roof in the game.

## Triangles and levels

`far` (both links with their piers): 4,954 triangles, 1,722 on weak devices. `near` (two bus stops): 276 and 138. The shell of the station is built
by the world and not counted here. On "low" and "lowest" there are fewer posts on the links, no bracing under their floors, and no second bus stop.

## What was checked, and what was not

Checked:

- The tests: the exits against OpenStreetMap; the walk from both exits to both platforms and back with the guide; the doors of the hall and the
  start of each link (the floor of the link begins inside the wall, so that nobody falls at the door); the lines of the links; the end of
  each link at a wall of the map; the piers clear of roads, paths, houses and water; room for vehicles under the links where they cross a road; the map's old
  footway to the car park gone.
- The game, on "auto" (it was "medium" on this Mac) and on "lowest": the station from the highway side and from the lane, the hall with its two doors, both links inside and
  from outside and their ends, the stairs, the bus stops, by day and by night.
- In the game on "lowest" somebody walked both links from the hall door to the end wall and back, and the guide's way from each exit to each
  platform and back, with the walls of the real map: no fall, no stop.

**Not checked:** on a real phone; on the levels "high" and "low"; a train arriving at the platforms; the guide on the links (it only leads to the
exits). **Not known:** the real heights of both links; what holds them up; the names of the exits on the boards (the data has A and B from OSM, and
the game uses them); the inside of the mall behind the end wall. The world's generator put made-up shop signs on the block of 1 Utama E (for
example a hairdresser and a stationer): they were **not** the real shops. The key `style` in `shared/stations.js` now draws the block as a plain
office block, so those signs are gone; the real shops are not built.
