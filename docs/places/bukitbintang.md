# Bukit Bintang (MRT KG18A, Monorail MR6) and the crossing around it

Built on 25 December 2026 from the study in [docs/handover/bukitbintang.md](../handover/bukitbintang.md) (24 and 25 December 2026).
Code: `src/stations/bukitbintang.js` and `src/stations/bukitbintang/` (one file for each place, `look.js` puts them together), the
entry `bukitbintang` in `shared/stations.js`. Fahrenheit 88 with Starhill, Pavilion and Sungei Wang were first built by helper
sessions, one for each. The builder looked at every result in the game before it went in.

The builder did **not** look the place up again and watched no video. Sizes, colours and places are those of the handover. It took
them from Street View, videos and photos, and marks every number: **[M]** measured in several pictures, **[R]** read off a picture
by eye, **[G]** a guess. Photos, videos and map data are only for looking. Nothing of them is in the game or in the repository. All
pictures on screens and boards are painted by us. Names are plain letters, without logos.

## Sources

All are in chapter 15 of the handover, with the minutes to look at. Dates are the dates of the picture.

| Short | What | Date |
| --- | --- | --- |
| H | The handover itself: sizes, places and colours of every part, each with [M], [R] or [G] | 24 and 25 December 2026 |
| SV | Google Street View of the streets, the bridges (9 cameras, 302 readings) and the monorail | May and June 2024; the bridges also August 2025 |
| V1 | Video `FbHauh5I8aA`: along Sungei Wang, the lane and Redland, the screen of McDonald's, the corner of Lot 10, Fahrenheit 88 | 22 and 23 December 2026, the newest |
| V2 | Video `tp7C1zGHAPE`: fountain, Starhill, Fahrenheit 88, Pavilion, the crossing, Lot 10, the red board from below, entrance A | 7 June 2026 |
| V3 | Video `cPDGcFQH-Zw`: a ride; both platforms, the food houses from the train, over the crossing | 31 May 2026 |
| V4 | Video `FG-e_MfhKSM`: the whole way on the bridges, door to door | 6 December 2026 |
| V5 | Video `d6GFPoF8gLM`: the station outside and inside, the track from above, the east hall, the walkways | August 2026 |
| V6 | Video `QcU9qGSqA6I`: Starhill and Fahrenheit 88, the stones before Starhill, Pavilion's east side, Pintu D, the square of Lot 10, the crossing with the red board, WOLO | 15 August 2026 |
| V7 | Video `d-D8xe8sRhU`: the canopy of Fahrenheit 88, Pintu D with the painted wall of Lot 10, Starhill | 20 December 2026 |
| V8 | Videos `gRlbBJZUwHI` (the box of screens before Lot 10) and `04kOBPm5E3A` (the screen of Redland at night) | 15 and 7 December 2026 |
| P | The photos named in chapter 15 (Commons, KL Walk Guide, Wikipedia and others), among them the painting beside the stairs of Sungei Wang | 2021 to 2026, the day is on each page |
| Map | The map of the game (`public/data`) and the lines in `shared/stations.js` | as in the repository |

Many photos are old. Signs, screens and paint change. The table "What changed over the years" in chapter 15 of the handover says what
stood when. Where a part is built after a December 2026 picture, that is the look of today.

## How to read the tables

*Matches*: what is as in the sources. *Still differs, and why*: what is not, or what nobody could know. Places and sizes are within
1.5 m unless the handover says better. "Weak" means the levels "low" and "lowest".

## The walkways

The letters A to I are those of chapter 6 of the handover. The code is `bridges.js`; the lines are the `links` in `shared/stations.js`.

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| A, east hall to platform B | H 6.3, V5, V4 | The place and the 3.3 m width. Cream steel frame with one slanting bar to every field, grey panels below, flat roof of grey ribbed metal with a pale edge, lamps. Heights: 6.4 m over the street at both ends | **Level.** In reality there are 10 steps down inside (1.7 m). The hall floor of the game lies about 2 m too low, so the steps cannot be put in (see "Needed from the shared code"). Column heads and the beams that bend with the stairs: not built |
| B, platform B | H 6.3 | The meeting point of A, C and D at (14.2, 1342.2) | Loose ends of beams were seen there on 25 December. Not looked at again |
| C, up to Lot 10 | H 6.3, V4, SV | 13 steps up (2.1 m), landing, a cream block that climbs 2.6 m with one narrow flight of 16 steps on each side, white sides, round roof; the U-shaped stairs of the map at (27.4, 1336.3) are gone (they do not exist in reality) | The red arch "Welcome to Lot 10" at (23.4, 1336.8) is not built. What lies behind the dark openings in Lot 10's wall: not known |
| D, over Jalan Sultan Ismail | H 6.3, V4, SV | Round roof of cream plastic in pieces, a low flat roof of bronze glass where the monorail passes (x −5 to 4), low walls with two pipes, 4 steps at the east end, a green band with the name | Height 5.8 m (real 6.1). One round concrete column with a head stands at (4.5, 1346.5); the measured one is at (0.3, 1347.7). The brown ribbed double column at (−16, 1355.5) is not built |
| E, up to the west hall | H 6.3, V4 | The ramp now ends at the real south exit of the west hall (−25.2, 1323.7), so the hole and the bare beams are gone. White-cream beams, a nearly flat peach roof, long lamps under it, one blue column with its head at (−20.2, 1338.8), the lift beside it (pale metal, dark fields to the street, black foot) | The ramp is almost level (5.8 to 6.1 m). The real one climbs about 1.5 m (5 %), and its hall is 2 m higher. The real ramp has three blue columns, the other two are not coloured here. The cable tray along it is not built |
| F, end at Sungei Wang | H 6.3, V4, P | Level to a cream wall with a brown-framed double door and the name. **Below it: no bare ramp any more**, in its place a dark staircase 4 m wide, 12 steps up 2.0 m, a landing and a second brown-framed door in a box, low dark walls with steel rails, three black stone balls at the foot. Beside it our own painting of faces in red, blue, orange and white on the old house, 8 m long | The number of steps is not known. The rail is not curved round the first blue column. The painted piano keys and pond on the ground are not built. How the lower door joins the lobby: not known, ours has a warm room behind it. The painting is **not** a copy: the faces, their colours and places are ours |
| H, the street stairs of the station (A and C) | H 6.3 | Not changed by this work | Both feet are 10 to 12 m too far south. The silver ribbed roof and the portals are not built. See "Needed from the shared code" |
| I, level bridge into Lot 10 | H 6.3, V5 | Green frame with the word "Welcome", white ceiling, grey floor | 6.4 m wide (real 6.5 to 7.4, 9 to 10 at the wall). The roller shutter, the red "Lot 10" under its edge: not built |

## Lot 10 and the ground before it

Code: `lot10.js`. All heights H of chapter 5 of the handover (y = H + 48.8).

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| The steps on the south side | H 5, V2, V6 | Open walk below with white round columns, white edge of the first floor, red strip, green steps with salmon pink bands, dark terrace with plants, the green band of the roof on round columns | The front stands on the outline of the map. That is 3 to 6 m west of the real wall of the steps, and the columns of the roof band stand 1.1 m in front of the real line. We kept the map, so the guide and the walls agree with it |
| North front and west side | H 5, SV, V1 | High shop windows all round, folded white metal with a broken upper edge, the wide green band with two red lines, the ISETAN board, the name LOT 10 in red bent round the corner, slanted green glass over the door of the north front, bushes on the roof, a field of windows with silver blinds further south | The shop windows are two pictures of ours, each also mirrored. The shops behind them are not the real ones |
| The corner at the crossing | H 2, 5.4 | The corner as it was until June 2026, **chosen by the owner on 25 December 2026**: a glass front of four rows of panes, 8.8 m over the street, on the round part (about 20 m); a white square column at its north (left) end; a wide flat dark grey canopy band over the glass (3.8 m out, 0.4 m thick); above it the white folded metal, 9.2 m over the street here and 5 m along both sides; then the green with the two red strips | **The real corner looks different now, and ours is like this on purpose.** Since October 2026 the real front has hoarding, and in December white cloth and cream panels with a line of light (V1, 22 and 23 December 2026). Nobody has a picture of the finished corner. We built none of that: no hoarding, no cloth, no cream panels, no line of light. The glass is a picture of ours (the shops behind it are made up); pale steel posts stand between the pieces (not on weak devices) |
| The glass tower behind the food houses | H 5 | Round tower of blue glass, 33.6 m, strong blue and pale rows in turn, a band round the roof | The round green top on the roof is not built |
| Wavy canopies, big grey roof, kiosk, palms, cube | H 5, V8 | Cream canopies on round grey columns (one bow for each column), dark glass screens beside them, the foot of the big grey roof on one column at Jalan Walter Grenier, the police kiosk with dark blue boards, royal palms, the cube of screens on one edge in a round piece of grass | The canopy columns stand where the footpath of the map is, 2 m west of the real ones. The pictures on the cube are made up. The ground there is about 2 m too high (shared data) |
| Not built | H 5 | | The glass house of PAYGOPLUS at x 11.5 to 17.9, z 1313.5 to 1334.5. Hedges. The arched roof house. The flat canopy over the square. Flagpoles and white ribbed tubs |

## The monorail: track, deck, columns

Code: `track.js`, `deck.js`, the entrance code in `bukitbintang.js`. Only what the files of the station can do alone.

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Red board under the beams over the crossing | H 7, V2 (6:55), V6 | 23.7 m long, 1.9 m high, 0.6 m thick, black frame, half round black ends, dark red with white words on both sides, lit at night | The west side of the board in 2026: not known |
| Net walkway between the beams | H 7, V5 (0:47) | A strip 3.1 m wide, from (−19.25, 1282) just north of the station to (−44.9, 1205), over the crossing | From above it looks like a smooth plate, not like a net (there is no cut-out material in stations). How far it goes south in reality: not known. The shared code draws no walkway along the rest of the line |
| The two columns of the crossing (K0, KN) | H 7, V8 | A black coat, a black head under the beams and a cube of screens on each | They stand on the columns of the map. The real ones are 8 m (K0) and 4 m (KN) away. The pictures on the screens are made up |
| Both ends of the deck | H 7, V3, V5 | Cream bands with a bow below, a green plate with the name in the middle, white plates up to the platforms. The platform ends are open now (a skirt of white metal, grey mesh, pale green glass) and no longer white tubs | The bands sit 2 m too low because the hall is 2 m too low. The colours change over the years (white 2017 to 2018, green 2020 to 2024, cream since April 2026): cream is built |
| Two long boxes in the planted strip | H 7, V6 | Cream yellow, a bright green north end, adverts | They stand on the road line of the game, which lies about 6 m too far west, under the track (shared data) |
| The rest of the line | H 7 | Not changed by this work | The white barrel roof, the flat brown underside, the columns beside the track, the recess, rails and brackets on the beams: see "Needed from the shared code" |

## Sungei Wang

Code: `sungeiwang.js` (a helper built it from chapter 8 of the handover; the builder read it all and changed the emblem).

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| The front along Jalan Sultan Ismail | H 8, V1 (16:00 to 19:24), SV | The coloured triangles with the name, the orange portal, the gold wall with plates of holes and the big screen (15 × 10 m), the pale green tower over the main entrance with seven steps, a small gold wing, the dark wall of a steel grid with lit boards. Heights ± 1.5 m | The size of the screen is **not sure**. The picture on it is made up. The emblem on the tower is a plain letter S in a ring, not the mark of the mall (no logos) |
| The covered way | H 8, V1 | Roof of dark ribbed metal with a strip of glass, 13 white columns on grey stone feet, a curtain of lamps, a planted bed with shrubs and palms and steel posts before the main entrance, rafters (built only when somebody is near) | The columns were green in 2019 and are white-grey since 2024: white is built |
| Not built | H 8 | | The taxi lay-by. The red-brown pavement. The north end (steps, blue columns, a 7-Eleven). The boards of Gate A and B. The white cloth roofs south of the mall. The side towards Jalan Bulan |

## Fahrenheit 88, Starhill, Pavilion

Code: `fahrenheit.js`, `starhill.js`, `pavilion.js`. Pavilion and Fahrenheit 88 are far from the station. Near parts load only within 330 m (high), 240 m (medium), 150 m (low) and
100 m (lowest) of it, so on the weak levels these two places have their far parts only.

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Fahrenheit 88 | H 9, V2, V6, V7 | The round corner (11.8 m) with the curved screen (35 m long, bent), the red name, the dark tower of 54 m with pale ribs, the white flats of 81 m behind it, the long glass canopy with big red letters, the banded block at the west end | The three low round steps, palms and lamp posts are not built. The pictures on the screen are made up. The screen did not exist before June 2024 (older photos show flat boards) |
| Starhill | H 10, V2, V6, V7 | Warm glass shops below, two round white plates like the brims of a hat, the name in white letters, above them the crystal of tall narrow triangles of dark glass and pale pleated panels with a broken top edge | The chessboard stone before it, the steel frame with sky behind it and the big standing letters are not built. The two small pavilions (Sephora, Coach) are plain boxes. Before 2019 the folded skin came down to the ground: not built |
| Pavilion | H 11, V2, V6 | The corner of the tall tower with golden fields and the very large screen, two flat canopies, two blocks with upright fins and the names in plain letters, the high glass gate between them with its roof and name, the long wall of grey stone with 11 shops (each with its own band and name board), the crystal fountain | The passage "CONNECTION", the pale strips and the black round stone on the ground, the curtains of lights and the trees are not built. The long wall is a thin skin before the block of the map. The width of the gate (12 or 17 m) is not sure |

## The crossing

Code: `crossing.js`, `look.js` (the pictures), `street.js` (hedges, railings, lamps, Jalan Alor). The yellow stripes come from the map and from
`yellow` in `shared/stations.js`.

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| McDonald's | H 12, V1 (21:06), V6 | A round house of two floors of gold glass, one giant curved screen three times as wide as high, the names on the front, the board of a shop at the right end | The picture on the screen is made up. In August 2026 the frame was empty, in December it had the giant screen: the December look is built |
| WOLO | H 12, V6, V8 | The foot of brown brick with high round arches, above it a tower of black glass with three red screens of 7 × 9 m at the corner, the name boards, the hotels beside it | The pictures on the screens are made up |
| Redland (before Yayasan Selangor) | H 12, V1, V8 | Ten floors of pale concrete with thick ledges, the very big dark screen over the upper floors, golden arches with green shining panels at the foot, the name on the roof and on a board | The screen is dark in the game. The real one shows pictures at night (V8): not built. The old name board is gone |
| The red tower behind McDonald's, red ground for motorbikes | H 12 | A pointed roof, 16 bands; red ground in front of the stripes | — |
| Traffic lights | H 12 | Poles at the kerb with an arm over the road | The lamps stay dark: the game does not tell the stations which light is on |
| The yellow stripes | Map | Across and diagonal, from the map | Not compared with the real stripes after the change |
| Pintu D (entrance D of the MRT) | H 13, V6, V7 | A higher box (5.6 to 6.4 m) of dark glass, three advert boards on each long side, the letter D on a tall dark grey post | Not compared with photos again after the change |

## For the guide and the lesson

The real way, from chapter 6.1 of the handover. The game has the same shape except where it says so.

- The monorail station has two street stairs, A in the west and C in the east. Both go **down to the north**. In the game the feet of both stairs are 10 to 12 m too far south.
- From the east hall: south door, walkway A, platform B. Real: 10 steps down. Game: level.
- From B to the **east**: 13 steps up, a landing, two narrow flights further up, into Lot 10. From B to the **west**: 4 steps down, the bridge over the street, the west junction.
- At the junction: **straight on** to the upper door of Sungei Wang (no steps), or **north up a ramp** (no steps) to the west hall, with the lift beside it.
- **Without steps:** lift, west hall, ramp, junction, Sungei Wang; and east hall, level bridge, Lot 10. There is no way down to the street from the bridge on the Lot 10 side.
- At Sungei Wang the stairs at the street lead **into the mall**, not up to the bridge. The game has that now.

The test "the guide finds a way from the crossing to every entrance" passes. A robot walked the lines from door to door (see below). The words of the lesson were not read again.

## Weak devices

The whole street counts: `far` 27,895 triangles on strong devices (limit 40,000) and 9,797 on weak ones (limit 10,000), `near` 25,479 and 8,276
(limits 30,000 and 10,000). **The street is at its limit for weak devices.** Anything new needs a trim elsewhere. Trims so far: fewer ledges at
Redland and the hotels beside WOLO, 8 bands on the red tower, plain roofs on the bridges, a plain dark ramp in place of the steps at Sungei Wang,
fewer corners at Starhill, less detail at Pavilion and Fahrenheit 88. "lowest" was looked at in the game for the crossing, the station and the
bridges, Sungei Wang with its stairs, Fahrenheit 88, Starhill and Pavilion: all read well, with fewer details.

## What was checked, and what was not

Checked on 25 December 2026, in the built-in browser of the Mac (Chrome engine), on one Mac that other sessions also used:

- `npm test` (175 tests, with the Blender tool of `origin/blender` joined in) and `npm run build` pass.
- Looked at in the game on "high": the crossing by day, at dusk (19.2) and at night (21.5); Sungei Wang by day, dusk and night; Pintu D from the pavement; the stairs of Sungei Wang and the painting; the red board at night; the walkways from below; the new corner of Lot 10 (glass front, canopy band, white column) from the crossing, from close and from the west side, by day and at night (21.0). On "lowest": the crossing, the entrance, the station strip, Fahrenheit 88, Starhill, Pavilion, Sungei Wang, the stairs and the corner of Lot 10.
- A robot walked with the real walking code (`player.walk` with the solids of the game): east door of the hall, walkway A, platform B, up to Lot 10 (heights 6.4, 8.5, 11.1); platform B, over the street, to the door of Sungei Wang (5.8); the ramp from the junction to the west hall (6.0 to 6.35); the level bridge into Lot 10 (6.4); the new stairs from the street up 2.0 m to the lower door. All came within 0.4 m of the planned heights (the robot stops about 0.4 m before each point).

Not checked:

- `npm run check:devices` was **not** run: other sessions work on the same Mac. It has to be run before a pull request.
- No phone, no Safari, no Firefox, no Windows.
- At night only the crossing, the red board, Sungei Wang and the corner of Lot 10 were looked at. Fahrenheit 88, Starhill, Pavilion, the rest of Lot 10 and the bridges were looked at by day only.
- Nothing was compared with new pictures. Everything is from the handover, so its [R] and [G] marks hold for this document.
- The words of the lesson and of the guide were not read in the game after the change.
- The names on boards were not checked against the real boards again.

## Shapes from Blender

**None so far.** Since 25 December 2026 the shared Blender tool may be used (`models/README.md`): all models of one place together at most 150 KB, only for clumsy
shapes (curved, folded, rounded), only shapes we make ourselves. Everything here is built in code, also the folded metal of Lot 10: upright folds are flat faces. These
three could be made with the tool later, if somebody finds the code shape clumsy when looking again:

| What | Size | Where the measure comes from |
| --- | --- | --- |
| The round glass tower of Lot 10 | 33.6 m high; round part with the middle at (41.8, 1353.1) and radius 6.1 m; panes 1.2 to 1.35 m, 13 rows of glass. Now a line of 7 points, rounded once | Chapter 5.2 of the handover [M, 0.4 m] |
| The crystal of Starhill | About 11 to 27 m high; tall narrow triangles of dark glass and pale pleated panels, a broken top edge with points | Chapter 10 of the handover [R] |
| The three bowls of the fountain of Pavilion | 3.6 m high, the lowest bowl 6 m wide, a round pool of about 10 m with a black edge | The owner's page and videos, chapter 11 of the handover [R] |

## Needed from the shared code

Not in the files of the station. Session C owns them. In this order:

1. **Raise the hall floor of MR6 by about 2 m.** `shared/station.js` puts the hall floor of every raised station 5.4 m below the rails, here y 56.35. Real is 57.5 (west hall) to 58.4 (east hall). Then: walkway A gets its 10 steps (`BRIDGES` `hall`, `door` and `level` in `bridges.js`), the cream bands at the deck ends (`deck.js`) move up by 2 m, and the doors of the hall can follow the real gates.
2. **Doors of the hall and the feet of the street stairs** (`src/transit/stations.js`). Real: gate A at z 1301, gate C at z 1293, feet at z 1283 (A) and z 1278 to 1280 (C), both stairs going down to the north. Game: both doors at u = 0, the feet 10 to 12 m too far south. The doors cannot move while the inner stairs of the shared hall hang on them.
3. **A switch "this station draws its own roof, deck and columns"** in `src/transit/stations.js`: `vaultRoof` (line 195), `hallShell` (197), `legs` (199), `walkwayShell` (202). Today the white barrel roof, the flat brown underside and the columns beside the track can only be covered, not replaced. The height of the ridge of the real roof is not known (H 17).
4. **The road under the track.** `move` in `shared/stations.js` moves footpaths only. `mend()` needs a new field that moves the points of a **road** and makes it one-way. The road along Lot 10 lies about 6 m too far west, under the track, and counts as two-way. The 31 MB of map files need not be built again for this.
5. **The columns along the line:** `beamColumns()` and `stationColumns()` in `scripts/lib/site.mjs`, baked into `public/data/transit.bin`. The real columns near the crossing stand 8 m and 4 m from the ones of the map.
6. **The whole line:** `monorail()` in `src/transit/track.js:309` should draw the recess, the rails and brackets on the beams and the net walkway along all of the line, not only over the crossing. Beams and platforms are 1.1 to 1.3 m too high. The real station has two halls and a wider hall; the game has one.
7. **Traffic lights:** `green(j, g)` of `src/life/traffic.js` is not handed to the stations. The lamps of the poles stay dark.
8. **The ground at Jalan Walter Grenier** is about 2 m too high. The food houses, the canopies and the foot of the big grey roof stand 2 m too high against Lot 10.

## To do

For the owner: nothing is open about Lot 10's corner. They chose the white folded metal on 25 December 2026, and it is built. If they want the real corner of
today after it is finished, `corner()` in `lot10.js` is the part to change. The pull request waits for the owner's yes.

For the builder, in this order: the items marked "Not built" in the tables above; the real 10 steps in walkway A after number 1; look at
Fahrenheit 88, Starhill, Pavilion and Lot 10 at night; `npm run check:devices` before and after anything that changes the weak numbers;
one test on a phone at the very end.
