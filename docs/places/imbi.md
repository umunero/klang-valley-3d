# Imbi (Monorail MR5) and Berjaya Times Square

Studied on 25 December 2026 for the branch `place-imbi-hang-tuah`. Code (when built): `src/stations/imbi.js` and `src/stations/imbi/`, the entry
`imbi` in `shared/stations.js`.

Marks as in [bukitbintang.md](bukitbintang.md): **[M]** measured in several pictures, **[R]** read off a picture by eye, **[G]** a guess.
Photos, videos and map data are only for looking. Nothing of them is in the game or in the repository. Names are plain letters, without logos.

## Sources

| Short | What | Date |
| --- | --- | --- |
| SV | Google Street View on Jalan Imbi, cars: "1 Jln Imbi" (x -257, z 1682, under the west end of the station, four directions) and "Jln Imbi" (x -352, z 1718, looking east) | May 2024 |
| SVi | Street View inside Berjaya Times Square, made by other people. Looked at only to see how a corridor of the mall looks; it is not used for the outside | August 2016, July 2018 |
| OSM | OpenStreetMap through Overpass: the five entrances, the footbridges (layer 1), the covered footway, the corridors inside the mall | 25 December 2026 |
| W | Wikipedia, "Imbi station": levels, number of exits, opened 31 August 2003 | read 25 December 2026 |
| Map | The map of the game (`public/data`) | as in the repository |
| WC | Wikimedia Commons, "Category:Imbi Monorail Station": the platforms, the hall and the gates | 2021 and January 2026, seen 25 December 2026 |

## What the station is

- Elevated, over Jalan Imbi, two side platforms, concourse one level below them (L1: gates, ticket machines, an escalator up from the
  street for people outside the gates), a "pedestrian linkway" (the footbridges) at the same level (W). **[M]**
- **Five exits**, A to E. Two on the west side lead into Berjaya Times Square and Plaza Berjaya across the road, two on the east side
  lead to both sides of Jalan Imbi (W). In the game the station has two made-up exits, B and D.
- In the game's frame of the station (u along the track, towards east-north-east; v across it, positive to the south):

| Exit | OSM place (x, z) | u, v in the station frame | What it is |
| --- | --- | --- | --- |
| A | -209, 1639 | 38.5, -21.5 | north side, east end; wheelchair "limited" in OSM; steps at layer -1 in OSM |
| B | -244, 1646 | 3.0, -24.6 | north side, middle; a footbridge leads there (-236, 1663) to (-244, 1646) to (-254, 1635) |
| C | -195, 1678 | 41.0, 19.9 | south side, east end; steps up to the bridge level at (-225, 1688) |
| D | -244, 1689 | -9.1, 16.7 | south side, a bridge (-244, 1689) to (-235, 1686) |
| E | -231, 1700 | 0.3, 30.9 | south side, the steel stair tower of Berjaya Times Square; a bridge (-237, 1680) to (-231, 1700) |

- Jalan Imbi under the station: two carriageways, 10.7 m (north, centre at v -7.8) and 17.3 m (south, centre at v +4.4), with a gap of
  about 2 m between them under the middle of the station. **[M]** from the map, SV shows three lanes and a bus lane.

## What Street View shows (SV, May 2024)

1. **The deck from below**: black steel trusses, concrete piers with a steel Y on top. The piers stand in the strip between the
   carriageways and in the pavement. **[R]**
2. **The steel stair tower at the west end** (exit E): a zigzag of three flights with landings, grey steel, railings with a flat top
   rail, a green sign at each landing, fixed to the front of the mall. At the top an **arched canopy** over the landing and a **covered
   bridge**: a boxy tube with a pale roof that slopes up, a white panel on its side with a worn picture. **[R]**
3. **Berjaya Times Square**: the podium and the two towers are **copper brown** with vertical ribs and a stepped crown; the corner
   of the podium is round. The map has 203 m for the towers. **[R]**
4. **West of the station** on the north side: a long grey building with an arcade and palm trees. A construction hoarding (green) along
   the south pavement, where Plaza Berjaya was.
5. The pavement edge is painted black and yellow; a red and white bus lane marking on the south carriageway. **[R]**

## What the game has now, and what differs

Built on the branch `place-imbi-hang-tuah` (25 December 2026); the files are `src/stations/imbi.js` and the folder `src/stations/imbi/`.

- **Exits**: the five real ones, A to E. Their stairs end within 4 m of the entrances of OpenStreetMap: A and B on the north side of Jalan
  Imbi, C, D and E on the south side, E at the front of the mall. The loose raised footways of the map around the station (grey slabs that
  hung in the air with nothing to hold them) are dropped (`drop` in `shared/stations.js`), as at Bukit Bintang.
  B stands 1.5 m to the west of the first place (round 2): a pier of the footbridge of the map stood in front of its stairs. That pier and the one beside
  the foot of E hold nothing since the footbridges are dropped, so they are gone too (`columns` of the site). E stood 2 m farther out at first, because its foot stood
  in the edge of a building of the map (16 m high), and so its stairs lay inside the wall of the hotel of Times Square. Now it comes down in front of that wall
  (`out: 18.3`, 2.5 m nearer than the entrance of the map). Both buildings (the one at the foot of E and the one the stairs of B crossed) are no houses: in OpenStreetMap (ways 583622245 and 583622244) they have
  only `building=yes` and `layer=2`, they are the roofs over the stairs of the station itself, and no shop houses show in a satellite picture. `hide` of the site takes
  them away since 25 December 2026 (the middles of their corners at (-229.9, 1686.6) and (-240.2, 1654.6)). The stairs of B, D and E come down in the open now.
- **The shell** (`shell.js`): a deck of black steel with a truss on each side, ribs across below and lamp strips; five slim grey steel
  piers with a Y at the top in the strip between the two carriageways; the ways down are those of Bukit Bintang in a paler metal
  (`way()` of `src/stations/bukitbintang/shell.js`, which is exported now; its stairs lead towards +u, towards -u or straight on, as `shape.step` says). The board of the arches says "Imbi" and MR5.
- **The street**: the bus stop "Monorel Imbi / Times Square" (KL121) with a shelter, as in the map.
- **Berjaya Times Square**: see `docs/places/timessquare.md` (made by a helper session). Two things of it live in the station's own
  files: the `hide` list of the site in `shared/stations.js` (23 circles of 1.5 m take away the map's 23 boxes that the mall draws again,
  both towers of 203 m included; the two low shophouse blocks in front of the hotel and six boxes that the mall does not draw stay; a
  test in `tests/imbi.test.js` counts them), and the circle of the site (-120, 1725, r 190), which holds the whole mall. The north wall
  of the hotel stays plain up to 12 m where the stair tower of exit E stands.

Checked: `tests/imbi.test.js` (the five entrances, a robot that walks with the guide from every exit to both platforms and back),
`tests/stations.test.js` (budgets, weak devices); by eye by day and by night on "high" and "lowest" from the street and from above.

Size (25 December 2026, counted with the helpers of the tests, strong devices and weak ones): the file has `far` 4,221 triangles (weak 1,893) and `near`
630 (188). Times Square is all of `far` and 492 of `near`. The outside of the station is 6,973 (weak 3,572; before issue 40 6,881 and 4,788): the deck with its
trusses 1,734 (weak 658), the five ways 2,342 (1,324), the piers 340 (300), the rest is the vault of the line and the passage to A and C. The inside is 11,268
(weak 8,836; before 8,466 on both), like the other stations of the line. If the picture from the street has to get lighter: the thin upright pieces in the trusses
are about 480 of the deck and show least.

What differs from the real place:

- The hall is a closed room under the platforms in the game; in the photos it is an open deck with a glass office that has a green and white band.
- The steel stair tower of exit E is a zigzag of three flights in real life. The stairs of the game are straight and as long as the drop
  needs, so E has a straight stair with the usual covered bridge.
- The number and distance of the piers (12 m) and the pattern of the truss are guessed from the pictures of the deck from below.
- A long covered footway of the map along the north side (flag "covered", 250 m from (-75, 1602) to (-321, 1678)) is not drawn: in
  Street View it is the pavement under the guideway and the arcades of the shops, and the game already has both.

## Round 3b: the lead's checks (floating parts, flicker), what was mended and what is open

Mended: the strip lamps under the deck hang on every second rib now, in both forms (before, on weak devices and at some places on strong ones, they missed the
ribs). They were the loose lamps at y -7.54.

Mended in round 3d (25 December 2026, the lead found the cause): `way()` of `src/stations/bukitbintang/shell.js`, the ways down that Imbi shares with Bukit Bintang,
only knew stairs towards +u. At Imbi A and C lead towards +u, but D and E lead towards -u and B straight on, away from the hall (`dir` -1 and 0): the steps went the right
way, but the slab, the side walls, the round roof and the green front stood on the other side, in the middle of the houses of the map, and the parapet of the bridge ran
across the head of the stairs (33 of 33 rays at B, D and E, none at A and C). These were the wedge of the white panel across the floor, the parapet that could not be
walked through at the end of the bridge, and the two thin posts and six of the lamps that touched nothing. The stairs take their way from `shape.step` now; the parapet of the
bridge is open on the side where the stairs leave (+u for `dir` 1, -u for `dir` -1), and straight on (`dir` 0) both sides go on to the head of the stairs and the end has
no parapet and no cap. Looked at in the game by day, from the bridge and from the street, at B, D and E. The test `nothing lies across the head of the stairs ...` in
`tests/imbi.test.js` shoots 33 rays across the head of every stairs (also at Bukit Bintang); it fails on the old `way()`. Bukit Bintang (all `dir` 1) is the same triangle
for triangle (a hash of all triangles of MR6 before and after). The flicker of 0.5 m2 at (15.3, -5.56, 32.49) (white wall of the stairs and concrete in one plane, at the
landing of E) is gone too: `flicker.mjs` shows only the stair walls of the hall of the shared code (pull request 23) and pieces under 0.05 m2 at MR5 now.

Mended with issue 40 (25 December 2026, branch `fix-monorail-boards`):

- The name boards of the platforms (u 22) touched nothing, and the stations showed the usual plain platform and hall. Imbi has the look of its line now
  (`monorail()` of `src/stations/lines/monorail.js`), in the colours of the photos (WC): a white ribbed vault on white bows, black tiles with amber squares, a steel
  rail at 1.3 m that the name boards rest on, green signs, a hall with beige tiles under ribbed sheets and cream beams.
- The three loose lamps (y -2.72, at u 22.2, 25.5 and 28.9) belong to the **passage** from the end of the hall to exits A and C (`galleries` in the shared code).
  Imbi draws its own ways and had left the passage out: no roof over it, and from u 26 on no floor, so people walked on air above the street. `passage()` in
  `src/stations/imbi/shell.js` draws floor, girders, a flat roof and posts. The beams of the monorail are only 3.9 m above that floor and the ends of the platforms
  3.35 m, and both came through the round roofs of the two ways that begin there: these are flatter now (0.55 m instead of 1.25 m).
- `tests/underfoot.test.js` looks for a floor under every way from a raised hall to the street, at all raised stations, strong and weak. It fails with the old shell of
  Imbi (and only there).

## Needed from the shared code

- (Done by the last `shared-code`, 25 December 2026: `yield* t.usual()` in a shell part draws the usual one and lets the file add to it. The
  files of Imbi were made before and still keep or leave out the usual roof; nothing is added to it.)
- Stairs that bend (landings and flights) would give exit E its real look; today `exitShape` allows only one straight flight.
- **Dev server:** a new station file is only seen after `npm run dev:still` is restarted.

## Not seen yet

- The east end of the station and the entrances A and C from the street (Street View there snaps to the indoor pictures of the mall). How the real passage to
  A and C looks.
- How the covered bridge reaches the mall at level 3 and what the mall's street front looks like along Jalan Imbi.
- The stairs of B, D and E after round 3d were looked at by day on a strong device only: not at night, not on weak devices (`plain`: the round roof and the walls have
  fewer parts), and nobody walked down them (only what is drawn was changed, not the floor or the walls people stop at). Whether people can walk through the parapet of the
  bridge was not tried.
- The post of the bridge roof that stood on the first step (at E, and at Bukit Bintang A and C) is gone: `way()` leaves out the posts where the stairs begin.
