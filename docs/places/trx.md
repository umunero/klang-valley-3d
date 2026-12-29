# Tun Razak Exchange (KG20 and PY23) and the places around it

Looked up on 25 December 2026: the map first, then three walking videos frame by frame, Street View of the plaza and Wikipedia.
Code: `src/stations/trx.js` (Kajang Line, KG20) and `src/stations/trxputrajaya.js` (Putrajaya Line, PY23), helpers in
`src/stations/trx/` (`boards.js`, `hall.js`, `rooms.js`, `street.js`), the entries `trx` and `trxputrajaya` in `shared/stations.js`.
Photos, videos and map data are only for looking. Nothing of them is in the game or in the repository. The videos were watched
through screenshots, without sound. Names are written in plain letters, without logos.

## Sources

| Short | What | Date |
| --- | --- | --- |
| OSM | OpenStreetMap through the Overpass API: the nodes "Pintu A" and "Pintu B", the footways, the outline of the plaza canopy, The Exchange TRX (way 863227716), Bangunan Exchange (way 1226461459), TRX City Park (way 1137841255, layer 2), the TRX-MRT CBD Link (way 1137841254), Exchange 106 Gallery (way 1115404234), the bus stop KL2359 "MRT Tun Razak Exchange Entrance B" | data of 25 December 2026 |
| Wiki | [Tun Razak Exchange MRT station](https://en.wikipedia.org/wiki/Tun_Razak_Exchange_MRT_station) on Wikipedia | read 25 December 2026 |
| V1 | Video "Exploring Walk", `jhj8S05E8q4`: platforms, the lower concourse, gates, the way to the mall | about 2023 (not noted exactly) |
| V2 | Video `B5nUZoBPsp4`: the plaza and Entrance A, the walk to the platform | 15 August 2026 |
| V3 | Video "JC's Discovery Channel", `m5vYBB5k__0`: Entrance B and the bus stop | 2026 (not noted exactly) |
| SV | Google Street View of the MRT Plaza and Entrance B, near 3.14260, 101.71993 | October 2025 |

The videos are not all new. Adverts, sponsor wraps and shops change; they are not in the game.

## The tunnels around the station

Four tracks meet here, and until 27 December 2026 their tunnels ran into each other ([issue 64](https://github.com/umunero/klang-valley-3d/issues/64)): from the front window
one saw the floor of another tunnel. Now the lower track dips so far that the rails are 5.6 m apart where one lies above the other. Where two tracks lie beside each other and one goes down below the
other, it swings out by up to 1.5 m first. The same was done on both sides of Ampang Park.

- **The heights are not the real ones.** Nobody has measured these tunnels. They are only so far apart that they fit. The station and its platforms are as before.
- The list is `BENDS` in [scripts/lib/settle.mjs](../../scripts/lib/settle.mjs), `npm run data:stations` lays the tracks. When the real heights are known, they go in there.
- Two tunnels closer together than they are wide (on many lines) have straight walls between them, see `tubeWall()` in [src/transit/track.js](../../src/transit/track.js).
- `tests/tunnels.test.js` looks at all tunnels of all lines: none may stand more than 2 cm in another one.
- How the ends of the tunnels are built, what was checked and what is open: [handover/tunnels.md](../handover/tunnels.md).

## Two files, one station

The data has two stations, KG20 and PY23, 17.5 m apart: two platforms each, one over the other. The game gives a hall to a file and a file
holds one hall, so each line has a file of its own and a hall of its own. The two halls lie side by side with a wall of 3 m between them
(a test keeps them apart). In the real station there is one concourse for both lines. The change between the lines is the shared one
(the "Change to ..." fade); a walk from platform to platform is not built (see the hand-over, "Needed from the shared code").

## The station

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Platforms, Kajang Line | V1, V2, Wiki | A ceiling of bronze square panels with white long lamps; cream wall panels; screen doors with black frames and a green band; pale polished floor with a dark guiding strip down the middle; the station sign on green | The real sign also says "20" and "Platform 1 Kajang": the signs on the platform come from the shared code. Number and place of the columns, the size of the panels, the exact brown: by eye. The adverts on the doors are the shared generic ones; no logos |
| Platforms, Putrajaya Line | V1, V2 | The same ceiling; grey-blue wall panels; a yellow band on the doors; the station sign with the yellow badge | The real sign says "23", "Platform 4" and "Kwasa Damansara via Kampung Batu": the signs on the platform come from the shared code, not from our file |
| Lower concourse (B4), paid area | V1, V2 | Black polished floor between the gates; white and grey glossy panels with cobalt blue accents on the side walls; four white columns; two ways down to the platforms; hanging signs "Platform 1 Kajang / Platform 2 Kwasa Damansara" (green) and "Platform 3 Putrajaya Sentral / Platform 4 Kwasa Damansara" (yellow) over the gates, "Keluar Way Out" signs inside | One hall for each line (see above). The real hanging sign shows both lines on one sign. Width (16 m), distance of the gates from the middle (10 m) and the number of gates (10 lanes): by eye from the videos, good to about 3 m. The backs of the signs over the ways down are plain dark |
| Gates | V1 | Silver flap gates with a green light, in a row across the hall at each end | Count and exact width: not known |
| Free halls | V1, V2 | Pale grey floor, white walls, grey ceiling with lines of light; three rows of silver ticket machines with blue screens against the west wall; a customer-service desk of glass with a sign on its roof | Number of machines (4 + 5 + 4) and the place of the desk: by eye. The beige wall behind the machines of the video is white here |
| Stairs to the street | V2, SV | Two flights, one to each entrance, with the escalator beside the stairs | The shared look of stairs and escalators: the video shows long escalators with a skylight in Entrance A |
| Way to The Exchange TRX | V1, OSM | From the north hall a corridor leads west to the mall: pale stone floor, beige panels with brass strips, glass doors at the end. 52 m from the wall of the hall, to the glass doors at the east front of the mall as the map draws it | The real way is long and bends, and the upper concourse (B2) has ceilings with an Islamic lattice pattern: not built. The mall behind the glass doors is not built: a dead end |
| Depth | Wiki, data | Wikipedia: 44.5 m. The data (and so the game) puts the lower rails of the Kajang Line 25 m under the street and the hall about 8 m below it | **Not resolved.** The depths come from the shared data. Not looked at further |
| Names and codes | Wiki, OSM | Tun Razak Exchange, KG20 and PY23, Kajang Line and Putrajaya Line. Earlier name Pasar Rakyat (Wiki) | |

## The street

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Entrance A, MRT Plaza | OSM, V2, SV | Stairs of both lines side by side (5.7 m apart) under a flat steel canopy on grey posts; the plate "MRT Tun Razak Exchange"; a skylight. The exit is at the node "Pintu A" | The canopy over the plaza (OSM outline, 6.4 m up, silver underside, a post every 11 m) is by eye in height and in the place of the posts; planters are made up. The long escalators of the video are the shared escalator beside the stairs |
| Entrance B, Jalan Tun Razak | OSM, V3, SV | A low building of dark glass and steel with a glass band (the map building, lowered from 11.5 to 6.8 m) and a glass prism over the stairs (`crystal`); the bus stop "MRT Tun Razak Exchange Entrance B" (KL2359) at its place; parked motorbikes with boxes; a zebra crossing | **The exit B of the data lay in the zebra crossing** (926.0, 1692.6; job 7a in `docs/NEXT.md`). It is moved to the node "Pintu B" of the map, (935.2, 1696.1), in `shared/stations.js`. The shape of the prism is simpler than the real one (it is flat in front); the motorbikes are a few rows by eye |
| The Exchange TRX, east front | OSM, V2, SV | The dark red-brown fins (alternating two browns) over a band of dark glass shopfronts with a canopy band, 27.4 m high, 137 m along the map line (OSM way 863227716). The name in plain letters on a plate | **No shop names are painted** on it (the generic city draws made-up ones on this kind of front). The map gives Bangunan Exchange 32.4 m: set to 27.4 m so that the front and the building behind it agree. TRX City Park on the roof (way 1137841255) and the inside are not built |
| The Exchange 106 | OSM, game | The landmark of the game stands at (788, 1779), about 150 m from the plaza, and is behind the tall buildings in between | Not looked at in this round; no change to `src/landmarks/exchange106.js` |
| Map buildings near the plaza | OSM | A block that stood in the plaza and three floating canopies near Entrance B in the map are left out (`hide` in `shared/stations.js`) | The shophouses on the edge of the plaza are the generic city's, with its shop names |

## For the guide and the lesson

- In: the stairs of A or B, down to the lower concourse of the line, through the gates, down to the platform the guide wants. Out: the same way.
  Tested for both lines, both exits, both platforms: no menu, nobody gets stuck.
- The way to The Exchange TRX is walkable to the glass doors (52 m). Inside the mall nothing is built.
- Changing from the Kajang Line to the Putrajaya Line: the shared fade. The real walk is not known; it is not built.

## What was checked, and what was not

Checked, 25 December 2026:

- The tests (`tests/trx.test.js`, 11): the exits of both lines, boards, heights, the two halls apart, everything in reach of the walls, in by both
  exits and down to both platforms of both lines, up from both platforms and out by both exits, the walk to the mall doors and back.
  `npm test` 388 pass (the whole suite). `npm run build` works.
- In the game on "high", by day (11:00): the plaza and both entrances from several sides, the front of the mall, the lower concourse of both
  lines from both ends, the corridor to the mall, all four platforms.
- On "high", by night (21:00): the plaza under the canopy, the front of the mall with its plate, Entrance B with the bus stop and the motorbikes.
- On "lowest", by day: the plaza with the canopy and the shelter of Entrance A, the front of the mall, Entrance B, and the lower concourse of one
  line. After a jump to the plaza the street needed about 40 s to appear (the test browser draws in software); somebody who walks there sees it earlier.
- Not checked: the street at night on "lowest", the front of the mall from other sides than the east, a phone or an old device,
  `npm run check:devices`, the walk from Entrance B to the bus stop with the guide.
