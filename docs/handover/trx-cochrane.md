# Tun Razak Exchange (KG20, PY23) and Cochrane (KG21) hand-over

Branch `place-trx-cochrane`, cut from `shared-code`, with `bukit-bintang-looks` merged in. What matches the real places and what differs,
with sources and dates, is in [docs/places/trx.md](../places/trx.md) and [docs/places/cochrane.md](../places/cochrane.md).

## Order of merging
1. `bukit-bintang-looks`, then `shared-code` (this branch is cut from them).
2. Pull request 6 (KLCC) and pull request 9 (`klcc-platform`, on top of it). Two small joins when this branch comes after them:
   - `shared/stations.js`: both branches add entries at the end of `SITES`. Keep both.
   - `src/stations/hall.js`: both branches have the same block that raises the circle of a station (`s.r`) at the start of `build()`.
     The lines are the same, so git should take it without a conflict. If it asks, keep one copy.
3. This branch.

## Done
- **Tun Razak Exchange: two files, one for each line.** The data has two stations (KG20 and PY23, 17.5 m apart) and a file has one hall, so
  `trx.js` and `trxputrajaya.js` share the helpers in `src/stations/trx/`: `hall.js` makes the plan of a hall for either line
  (`plan({ y, k, ... })`, `k` = +1 for the Kajang Line, -1 for the Putrajaya Line, whose platform points the other way), `rooms.js` the look of
  the platforms, `street.js` the plaza, both entrances and the front of The Exchange TRX, `boards.js` all signs (words only).
- **Lower concourse (B4) for each line:** paid area with a black floor, 10 lanes of gates at each end, two ways down, four white columns,
  free halls with ticket machines and a desk of customer service, a hanging sign per line over the gates, stairs to Entrance A (north)
  and B (south). The two halls lie side by side with a wall of 3 m between them (`tests/trx.test.js` keeps them apart).
- **The way to The Exchange TRX:** from the north hall of the Kajang Line 52 m west to glass doors at the east front of the mall.
- **Platforms:** the shared key `room` with a `build` of our own (`src/stations/trx/rooms.js`): a ceiling of bronze panels with white lamps over
  the shared one, cream (Kajang) or grey-blue (Putrajaya) wall paint, black screen-door frames with a green or a yellow band.
- **The street:** Entrance A under the steel canopy of the MRT Plaza (the outline of the map, 6.4 m up), Entrance B of dark glass (the map
  building lowered from 11.5 to 6.8 m and clothed) with the prism over the stairs, the bus stop of Entrance B, motorbikes, bollards, lamps,
  and **the east front of The Exchange TRX** (red-brown fins over dark glass, 27.4 m, no shop names).
- **Exit B of KG20 moved** from the data (926.0, 1692.6, in a zebra crossing: job 7a in `docs/NEXT.md`) to the node "Pintu B" of
  OpenStreetMap (935.2, 1696.1), in `shared/stations.js`. Cochrane keeps the exits of the data (the nodes of the map are 14 m and 4 m away).
- **Cochrane: one file** (`cochrane.js`, helpers in `src/stations/cochrane/`): the lower concourse (white panels, orange-striped columns,
  black paid floor, dark slatted ceiling), two ways down to the island platform, a way of 140 m from the gates to glass doors for MyTOWN and
  IKEA, two white entrance buildings, the glass pyramid, the bus stop of Entrance A.
- **The places Cochrane leads to** (`street.js`): MyTOWN (the walls that face the street clothed in grey panels over a dark podium, after the
  outline of the map and 22 m high), IKEA Cheras (a plain blue box, the name in yellow letters), Sunway Velocity Mall (the front on Lingkaran SV
  in orange, yellow, pale blue and white panels). They cover the made-up shop fronts of the generic city on those walls.
- **Tests:** `tests/trx.test.js` (11) and `tests/cochrane.test.js` (9), with a helper `tests/hallwalk.js` that makes a small city with the
  real player, guide, planner and stations: every exit to every platform and back, no menu, nobody stuck, the way to the mall and to
  MyTOWN walked to its end and back, all rooms inside the reach of the walls, boards in the sheets. `npm test` 388 pass. `npm run build` works.

## Traps
- **A hall lies in a circle.** What people bump into is looked up round the middle of the station within `s.r + 5` (box, in x and z). A tunnel
  that reaches out of it stops people with an invisible wall. `src/stations/hall.js` raises `s.r` from the rooms when it builds a hall
  (the same block as on pull request 6). The proper place is `src/transit/stations.js` (see "Needed", number 1).
- **Stacked stations have one platform per level, and the levels are not the same for both lines.** Kajang Line: level 0 is the lower platform on
  the west (towards Kwasa Damansara), level 1 the upper one on the east. Putrajaya Line: level 0 is the upper platform on the east (towards
  Putrajaya Sentral), level 1 the lower one on the west. The wells in `plan()` take the level per side.
- **The hall must be more than 4.6 m over the upper platform**, or the game does not know whether somebody is in the hall or on the platform.
  A test checks it (7 m).
- **`clad()` needs the real outline.** The first MyTOWN front cut through the building, because it took the corners of the south wall as a
  straight line. Follow every vertex of the map, and give the height of the map building, or the clothes stand free above it.
- Streets are built in the background: after a jump to a far place the fronts appear later (up to about 50 s in the test browser, which draws in
  software; on "lowest" later than on "high"). On weak devices the clothed walls have fewer, wider panels: choose colours by `t.plain` too.

## Guesses
- Size of the halls (16 m wide), distances of the gates (10 m), the number of machines: by eye from walking videos, good to about 3 m.
- The shape of the glass pyramid (11 m square, 6 m high), the posts and the height of the plaza canopy, the prism of Entrance B.
- The colours of the fins of The Exchange TRX, of IKEA and of the panels of Sunway Velocity Mall, and the pattern of that mall.
- The depth of the halls under the street (the data puts the rails 25 m (TRX) and 17 m (Cochrane) under it; Wikipedia says 44.5 m and 32 m).

## Shapes from Blender
None. Everything is made in code with `Build`. Nothing here is curved or folded enough to need it: the canopy of the plaza is a flat slab on
posts, the prism and the pyramid are flat faces. Nothing was built again because of Blender.

Shapes that may become Blender models later: the fins and the folded roof of The Exchange TRX (compare with photos first), the glass prism of
Entrance B, the slanted panels of Sunway Velocity Mall.

## Not built
- **The change from one MRT line to the other at Tun Razak Exchange.** It is the shared fade. A walk from platform to platform needs shared
  code (see "Needed", number 3). The real way is not known.
- The inside of The Exchange TRX, TRX City Park on its roof, the upper concourse (B2) with its lattice ceilings.
- The upper concourse (B1) of Cochrane under the pyramid, the inside of MyTOWN, IKEA and Sunway Velocity Mall.
- The backs of the signs over the ways down are plain dark (the hall draws a board on one side only).
- The covered bridge to Sunway Velocity is the generic city's; not checked whether people can climb it.
- Cochrane, seen on 27 December 2026: the back of the green board at the gates says "Platform Platform" with an arrow down. Who comes from the trains reads it, and there the way out begins (`wayOutBack` in `src/stations/cochrane/boards.js`). What the real one says is not known.

## Needed from the shared code (`src/transit/`)
1. The circle of a station `s.r` should cover all rooms of the hall plan where it is made (`src/transit/stations.js`, lines 63 to 100).
   Work-around in `src/stations/hall.js`.
2. A file with more than one hall, or a hub of two stations in one file. Tun Razak Exchange needs two files only because of this.
3. A walkable change between two lines that both lie below ground. `PLACES` in `src/transit/passage.js` is private and made for a raised
   second station; stacked stations need the shape of an island platform (the Kajang Line platforms of Tun Razak Exchange lie over each other).
   The real facts about the change are needed first.
4. Rooms that are not rectangles: the real way to MyTOWN is diagonal and bends.
5. Signs on the platform with the words of the file ("Platform 1 Kajang", "23", "via Kampung Batu"). The platform sign comes from the
   shared code and has only the name of the station.
6. **Done with issue 35, see [doors.md](doors.md).** The bridge to Sunway Velocity is not in the list. Before: planner: walks through halls, tunnels and bridges. It knows only the streets: 178 m to a point in front of MyTOWN, 380 m to IKEA, 680 m to
   Sunway Velocity Mall (the tunnel to MyTOWN and the bridge to Sunway Velocity are not in it).
7. The depths of the stations in the data (see "Guesses").
8. The made-up shop names on the ground floors of other buildings are the generic city's. The owner decided on 27 December 2026: none at
   towers, shophouses keep them.
9. **Mended (issue 31, 25 December 2026):** a grey box stood in front of the board with the direction over the platform doors, at Cochrane (KG21) and at
   Tun Razak Exchange (PY23). It was not the stairs of the platform but the walls of the stairs down in the ticket hall above: they were always
   4.2 m deep and hung through the ceiling of the platform, 1.13 m at KG21, 0.91 m at PY23, 0.43 m at Bukit Bintang (KG18A) and 0.18 m at KG20.
   `depth()` in `src/stations/hall.js` now ends them at the ceiling. `tests/readable.test.js` looks from the platform at all boards over the doors,
   at all stations below ground, and `tests/wells.test.js` at the stairs.
10. **Mended (issue 55, 25 December 2026):** the black floor of the paid area lay over the openings of these stairs, in all three halls: one walked into a black
   surface and through it. It was a second floor, drawn in `more()` 4 mm above the first one, without holes. Now black is the colour of the room itself
   (`rooms: [[..., { floor: 0x1f2226 }], ...]`), which leaves the openings free. `tests/wells.test.js` looks at these stairs too: its list of exceptions is empty.
   A floor of its own over a whole room is always wrong where stairs go down: give the room its colour.
