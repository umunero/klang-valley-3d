# Bandar Tasik Selatan (LRT SP15, KLIA Transit KT2) and the bus terminal TBS

Built on 25 and 26 December 2026 by B9. Code: `src/stations/bandartasikselatan.js` (the LRT station, the bridges, TBS and its street),
`src/stations/bandartasikselatanerl.js` (the KLIA Transit station), the two entries `bandartasikselatan` and `bandartasikselatanerl` in
`shared/stations.js`, the test `tests/bandartasikselatan.test.js`. What the shared code still has to do:
[docs/handover/bandartasikselatan.md](../handover/bandartasikselatan.md).

> **Status, 26 December 2026: this place rests, because of [issue 61](https://github.com/umunero/klang-valley-3d/issues/61)** (everybody works on the inside of
> Bukit Bintang first). Branch `place-bandar-tasik-selatan`; the last commit with code is `1649483`, and the tip of the branch is the commit that adds this note.
> Nothing is half done. `npm test` and `npm run build` pass. The place has no issue of its own. No pull request was opened. How to go on: [the end of this page](#where-to-go-on).

**No KTM.** The KTM Komuter station stands in the middle of this place and its trains stop here, but nothing of it is built or named on a
board. Where the real bridge runs through the KTM ticket area, the game draws a plain covered bridge.

Photos, videos, Street View and map data were only looked at. Nothing of them is in the game or in the repository. All boards are painted by us, in
plain letters, without logos. Marks: **[R]** read off a picture by eye, **[G]** a guess, **[OSM]** from OpenStreetMap, **[W]** from the article of
Wikipedia. "Weak" is the level "low" and "lowest".

## Sources

| Short | What | Date |
| --- | --- | --- |
| OSM | OpenStreetMap through Overpass: the station buildings (SP15 way 24375110, the ERL station way 43191005, TBS way 122345016), the entrances, the platforms, the bridges and covered footways, the bus stops and taxi bays, the car park, Menara KK | 25 December 2026 |
| W | Wikipedia, "Bandar Tasik Selatan station": what the three stations are, their platforms, the footbridge of 95 m, TBS (60 bus platforms, 150 taxi bays, 1,000 car bays) | read on 25 December 2026 |
| C | Wikimedia Commons, the categories "Bandar Tasik Selatan LRT Station", "…ERL Station", "…Railway Station" and "Terminal Bersepadu Selatan": 60 or so pictures, looked at on a contact sheet | 2016 to 2025 |
| SV | Google Street View: the LRT entrance in the south-east (July 2016), the station from the car park, the roads under the ramps of TBS, the south-west face and the west end of TBS (March 2024) | see each |
| Sat | Google Maps satellite view of the whole place | 2026 |
| G | Guides for travellers (what is on which level of TBS, where the bridge begins) | read on 25 December 2026 |
| Map | The map of the game (`public/data`), decoded: the shapes, the heights and the footways of the map | as in the repository |

## The real place

Three stations and one bus terminal make one complex of covered bridges. Walking from the LRT platform to the bus tickets takes about 5 minutes
over three covered bridges.

- **The LRT station (SP15).** One island platform on the **ground** [W, C]. The concourse is a white-painted concrete structure **over the platform**
  [C]. The platform has a white arched roof of steel trusses on blue columns with red bands [C]; the floor is grey tiles with a yellow tactile
  strip and a red edge [C]. The main entrance is in the **south-east**, the south-east access point of the whole complex [W]: a low canopy with the name
  on a blue plate, pink brick walls, wide shallow brick steps up to the ticket area, stainless gates with dark red wings under white lattice
  arches [C]. OSM has one entrance here: **A**, at (−3.6, 9067.4), and covered steps from it. The long covered bridge from TBS comes in at the
  north-west side of the concourse and goes through it [OSM].
- **The KTM station** (not built). Two raised side platforms, a concourse with gates, "linkbridge to LRT, ERL and TBS" [W].
- **The KLIA Transit station (KT2).** A **separate structure** north-west of the KTM station, with its own road access (from the road between Kampung
  Malaysia Tambahan and Jalan Sungai Besi) [W]. Two island platforms with four tracks [W]; KLIA Transit uses two of them. Big grey **barrel
  vaults** (curved, corrugated) over the concourse and the platforms on **white round columns**, magenta signs, a magenta ticket office
  [C, W]. The only way on foot to the other two stations is a **footbridge of 95 m** over the tracks, into the KTM ticket area [W]. It is a covered bridge with a
  flat grey ribbed roof, white slanting struts, steel railings, frosted white panels at the sides and a tiled floor with a yellow strip [C]. OSM has two
  entrances: one at the road side in the south-west, (−174.4, 9058.6), and one at the bridge end, (−114.1, 8979.0).
- **TBS, Terminal Bersepadu Selatan.** Opened 1 January 2011. 60 bus platforms, 150 taxi bays, 1,000 car bays [W]. A long grey and white building of about
  196 by 101 m [OSM, Map] with ribbons of green-tinted windows between ribbed grey bands [C]; **one huge white canopy of tubular steel trusses, sloping
  over the bus bays on tall white round columns** [C, SV]; a rounded west end [Sat]. Buses and taxis stand on the lower level, passengers wait
  and buy tickets on the **upper level**, which the bridge reaches [G]. Since January 2026 the gates take a QR code, and the ticket counters are closed [W]. The
  taxi lane is marked "TEKSI SAHAJA" under a lean-to canopy [C]. The roads of the buses run on **raised ramps of grey concrete on massive piers**, some painted yellow [C, SV].

### The bridges

OSM has the way [OSM]: from the main entrance of TBS (−85.0, 8901.8) a covered bridge on layer 2 runs south-south-east to (−68, 8935), where there is a **round
glass stair and lift tower** [Sat]. From there the bridge goes down by stairs (layer 1) and on at the level of the KTM concourse to (−48, 8997), along the
KTM building to (−33, 9012), through the LRT concourse (a "building passage") to (−17, 9034), and down by steps to the entrance A at the south-east. A branch
leaves the tower to the south-west to the KTM ticket area [OSM, Sat]; the 95 m footbridge of the KLIA Transit station joins it there.

The map of the game has the bridge from TBS as a covered footway at **10.8 m** over the ground at the doors of TBS, going down in three flights to **5.8 m** over
the KTM concourse and 6.3 m at the LRT. That is the only height data. **[G]** for everything in between.

## What the game builds, and how it differs

Triangles of the two files (`tests/stations.test.js`): the LRT file 7,080 far and 448 near (2,736 and 170 on weak devices); the KLIA Transit file 3,782 far and 142 near
(1,456 and 32 on weak devices). Every limit is far below (40,000 / 30,000, and 10,000 on weak devices). The platform roofs are drawn with the shell of each station. On weak devices
the taxi lane, the lamps under TBS and the second bus stop are not built.

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| LRT hall and platform | the look of the Sri Petaling Line (`lines/ampang.js`), the data of the station | One island platform on the ground, a ticket hall on a bridge over it, gates at both doors, the yellow strip, the stairs in the middle of the platform | The real concourse is white-painted concrete with pink brick; the game keeps the usual look of the line. |
| LRT platform roof | C | A white vault of corrugated sheet on white arches over both ends of the platform, **blue round columns with a red band**, each stands beyond the hall | The real arches are lattice trusses [C]; the game's are plain tubes. The real vault is wider than the platform; the game's is as wide as the platform and its edges. |
| LRT exit A | OSM node (−3.6, 9067.4) | One exit in the south-east: an 18.5 m walkway and a flight of stairs, its foot 2.4 m from where the covered steps of the map end; a post with the name at the foot of the stairs | The low canopy with brick walls and white arches over the real entrance [C] is not built. The two made-up ways of the data are gone. |
| LRT door to the bridge | OSM, W | A door in the north-west wall of the hall (u −2.2) opens on the bridge, level with the floor (54.13 m above the sea, 7.5 m over the ground); a board says "Bus terminal TBS" | In reality the bridge runs through the concourse of the KTM station and the LRT ticket area; the game's bridge starts at the door and has no KTM part. |
| The covered bridge to TBS | OSM way, Sat, G | 174 m from the door to the door of TBS, 3.5 m wide inside, 3.2 m floor; a gentle slope down 2.9 % to the foot of the tower, two flights of steps (2.3 m and 2.2 m) with a landing, then 48 m level at 10.6 m over the ground; dark panels below, glass above, ribbed white roof, posts, lamps; on 8 piers | The heights between the known points are **[G]**. The real tower is a round glass stair tower that is not built (the map's covered ramps run at its corner); the bridge turns there as a plain corner. |
| KLIA Transit hall and platforms | the look of the line (`lines/klia.js`), the data of the station | A platform on each side of the tracks, a ticket hall on a bridge over the tracks, gates, the magenta signs | The real station has two island platforms and four tracks [W]; the data of the game has one pair of tracks and two side platforms. |
| KLIA Transit platform roofs | C | **Grey barrel vaults** on white round columns | The real vaults are bigger and have skylights [C]. |
| KLIA Transit exit A | OSM node (−174.4, 9058.6) | One exit on the north-west side: stairs down to the road, their foot 1.2 m from the node; a post with the name of the line and two signposts ("Bus terminal TBS", "LRT") | The second entrance of OSM, at the end of the footbridge (−114.1, 8979.0), is **not built** (a flight of stairs from the bridge would do it). |
| The footbridge of KLIA Transit | OSM way, W, C | A door in the north-west wall (u −1.9) opens on a covered bridge, 139 m to the bridge of the LRT, 7.3 m over the ground; it comes into the long bridge from the side, through a gap in its wall, at the same height; on 5 piers (double columns where a path runs under) | W says 95 m: the rest of the line is the walkway from the exit. The real roof is flat and grey with slanting struts, the sides are frosted white panels [C]; the game's bridge is the same look as the other one (glass and dark panels). The map has this bridge flat on the ground; its ground path is still there under the new one. |
| TBS block | OSM way 122345016, SV, C, Sat | The outline (five corners, 196 × 101 m), 15.2 m high on legs: an open lower level (5.4 m), two levels of green ribbon windows between white ribbed bands, a white parapet, a roof, round white columns in three rows, and lamps under the soffit at night | The inside is not built. The real building has the front in grey and white bands; the colours here are a guess from pictures **[R]**. The rounded west end of the real building is a straight corner. |
| TBS entrance | C, G | A glass wall 13 m wide in the south-east face at the end of the bridge, a white canopy and the blue plate "TERMINAL BERSEPADU SELATAN", a board "Bus tickets", a wall of collision at the glass (people stop 0.4 m from it) | The doors do not open: the way ends at the doors, as the task says. |
| TBS canopy | C, SV | A white canopy of 9.4 m height over the west end on round columns (outline of the map with 12 corners), two inner rows of columns, radial tubes | The real canopy is a tubular steel truss and larger [C]. |
| The map's ramps of TBS | the map | **Left as they are**: the covered ramps and the flyovers of the map stay | Two ramps meet the bridge in the air at the tower; there is no connection, only a near miss. |
| Streets and signs | OSM, C, G | A post at each exit, two bus stops of OSM (one beside the car park); **a taxi lane** under the south-east face of TBS: a lean-to roof of 36 m on thin posts with a yellow edge, the board "TEKSI SAHAJA", yellow paving along the kerb; **signs hang under the roof of the bridges** at the join, where one has to choose: "Straight on: Bus terminal TBS / Left: KLIA Transit", the same the other way, "Left: Bus terminal TBS / Right: LRT Bandar Tasik Selatan" at the end of the footbridge, and "Straight on: KLIA Transit" for the way back | The wording is ours, in plain letters; real signs are different [R]. Not built: the bus bays, the road names, the yellow paving anywhere else. |
| Menara KK | Sat | The "shop" of 8,151 m² on the east side of the car park is drawn as an office block (`style`), without the made-up shops | Its look is that of the offices of the game, not the real glass front. |

### Exits as built

| Station | Exit | Where | Why |
| --- | --- | --- | --- |
| SP15 | A | wall v0 (south-east), u −3, out 18.5 | OSM node (−3.6, 9067.4) lies on its flight of stairs |
| SP15 | door "toTBS" | wall v1 (north-west), u −2.2 | The bridge; the gates of the door stand 2.3 m behind it |
| KT2 | A | wall v1 (north-west), u 1.6, out 0.2 | OSM node (−174.4, 9058.6), 1.2 m from the foot |
| KT2 | door "toTBS" | wall v1 (north-west), u −1.9 | The footbridge. It is only 3.5 m from exit A: two gate lines and two flights of stairs have to share a hall of 10 m, see the hand-over |

### What the sites change in the map

- `hide`: the grey box of TBS and the canopy west of it are drawn again by the file (two circles of 3 m round their middle).
- `style`: the 8,151 m² block at (−59.7, 9150.3) (TEKUN and Menara KK, offices).
- `drop`: 18 raised footways of the map between TBS and the LRT, which are made new in `links` (the covered steps, the tower, the walk through the concourse). The escalator
  from the footbridge of KLIA Transit stays: its top is `move`d up to the bridge (6.69 m).
- `cut`: the covered steps beside exit A of the LRT.
- `links`: 6 pieces for the LRT (the slope in two, the two flights of steps with the landing between them, the level part to TBS) and 2 for KLIA Transit. A line belongs to the tile of its
  first point and a person finds its floor only 40 m beyond that tile, so the long lines are cut at a corner near where the next tile begins (z = 9000). See the hand-over.
- The covered footway of the map on the ground under the footbridge of KLIA Transit (it starts at the foot of exit A and ends at the foot of the escalator) **cannot be dropped**: a ground path with a roof is not a lifted one. It stays.

### What was checked

By script (`tests/bandartasikselatan.test.js`, 12 tests; the whole `npm test` passes: 997 tests): the exits against OpenStreetMap; the walk from each exit to each platform and back with the guide; the walk
from each platform through the gates of the door, over the whole bridge to the door of TBS and back, with the floors of the bridge as the tile makes them and the walls of the bridges and of TBS
in the way; heights at the doors; slopes (a bridge under 4.5 %, steps between 20 and 70 %); every pier on the line of a bridge and clear of roads, paths, houses, water and the tracks; room under the bridge where it crosses a road or a track (5.5 m); no board names KTM.

In the game (port 5189, the built-in browser, 25 and 26 December 2026): by day and by night the bridges from the street, from the air and from inside (to the door of TBS and back), both platforms with
the new roofs, TBS from the south-east, the plate and the entrance; the same on "lowest". The player walked the whole way in the game from the LRT door to the door of TBS, from the KLIA Transit door to
the door of TBS (through the join), and back: every point at the height of the floor.

## What was not done

- The tower of glass at the corner of TBS, the bus bays, the road names, yellow paving other than at the taxi lane.
- The second entrance of KLIA Transit at the end of its footbridge.
- The inside of TBS and the KTM part of the bridge (no KTM).
- Real phone, Safari, Firefox, `npm run check:devices` (by order of the lead).

## What is not known

- Which letters the real exits carry. OSM has only the letter **A** (LRT, south-east). The game's second exit is a bridge door with a board, not a letter.
- The real heights of the bridges between the known points, and the real number of flights of stairs in the tower.
- How the real TBS is held up inside, and how its two levels join in the middle. The game draws the outside and the doors only.
- Whether TBS has level numbers on the signs that match the guides (the guides disagree about "Level 2" and "Level 3").

## Where to go on

Written on 26 December 2026 for a session that does not know this work.

**What is built.** Everything in the table "What the game builds": both stations with their roofs, the long covered bridge from the LRT hall to TBS and the footbridge of KLIA Transit
that joins it at J (−78.9, 8964.2), with piers and four signs, and TBS with its entrance, its canopy and a taxi lane. From every platform one walks to the door of TBS and back,
in the tests and in the game. The numbers of the bridges (corners, heights, gates) are in [docs/handover/bandartasikselatan.md](../handover/bandartasikselatan.md).

**What is missing, in the order that I would do it.**

1. **The guide.** It leads to exits only. It knows no door of a ticket hall and no place "TBS", so nobody is led to the bus terminal, although the bridge can be walked. This is shared code:
   [issue 35](https://github.com/umunero/klang-valley-3d/issues/35) (ways that begin at a door of the ticket hall), [issue 36](https://github.com/umunero/klang-valley-3d/issues/36) (ticket halls of raised stations),
   [issue 37](https://github.com/umunero/klang-valley-3d/issues/37) (small wishes of the places). The list "Needed from the shared code" in the hand-over says what this place needs.
2. **TBS.** The glass tower where the bridge turns (round, with stairs and lifts, at about −68, 8935); the bus bays under the block (60 platforms, with numbers); the rounded west end; the real
   bands of the front; road names; yellow paving beyond the taxi lane. The inside only if the owner asks: the order was that the way ends at the doors.
3. **KT2.** The second entrance at the end of the footbridge (OSM node −114.1, 8979.0) with a flight of stairs down to it. The real station has two island platforms and four tracks; the data of the game has
   one pair of tracks and two side platforms (changing that means `npm run data:build`: do not).
4. **SP15.** The low canopy at exit A with brick walls and white lattice arches; the white concrete and the pink brick of the real hall; lattice trusses instead of tubes in the vault.
5. **KTM.** Never. No KTM in the game.

**Sources that I still wanted to look at.** Looking only: nothing of them goes into the game or the repository.

- Street View on the bridge itself and in the concourse: the real signs (wording, colours, whether levels are called "Level 2" or "Level 3"), the width and the roof of the bridge.
- Pictures of the glass tower, from the street and from the bridge.
- The real heights of the bridge. Only three are from data (10.8 m at TBS, 5.8 m over the KTM concourse, 6.3 m at the LRT); the rest is **[G]**.
- The front of TBS (colours, bands), its west end, the numbers of the bus bays: newer pictures in the category "Terminal Bersepadu Selatan" on Wikimedia Commons, and Street View of March 2024 for the roads.
- KLIA Transit: the road side and the second entrance (category "Bandar Tasik Selatan ERL Station"), and how the real footbridge of 95 m reaches the KTM concourse.

**Next step.**

1. `git fetch`, `git merge origin/main` on this branch. It joins without conflicts (a trial merge with `84b13b1` passed 1,050 tests). Then `npm test`.
2. Look at issues 35, 36, 37 and 52. When the guide can lead through a door of a ticket hall: add the place "TBS" (its door is `TBS.door` in `plan.js`) and the ways. `viaDoor()` in `tests/bandartasikselatan.test.js`
   is the way from a platform to a door, made with the functions that `Stations.way()` uses.
3. Then one looks round with the sources above: first the glass tower and the bus bays (they are seen first), then the canopy at exit A. Small steps: tests, commit, push.

**How to look at it.**

- `npm run dev:still -- --port <your port> --strictPort`, open `/?3d`, click "Start walking". In the console: `game.player.place(x, y, z, 0)` jumps (the ground at TBS is 44.8 m over the sea, the hall of SP15 is at 54.13,
  the hall of KT2 at 51.62). Wait 10 to 50 seconds for the tiles. A free camera: `game.still = true; const c = game.camera; c.position.set(x, y, z); c.lookAt(x, y, z); game.render()`.
  That stops the clock too: for the night set `game.still = false; game.time = 21 * 60`, wait 4 seconds, and then place the camera. Hide the start menu with `document.querySelector('.kv').style.display = 'none'`.
- Pictures: `check-results/tools/stations/look.mjs` with a `views.json` of your own (see `check-results/tools/README.md`). Views that I used, in metres of the world, heights above the ground (`from` and `to` of a `spot` are in the
  places of the station: along, up from the rails, across):

| View | Position |
| --- | --- |
| SP15 and TBS from the south-east | at 8, 14, 9060, to −70, 8, 8960, fov 62 |
| The bridge on the way to TBS | at −57.5, 9.2, 8987, to −78.9, 9.2, 8964.2, fov 64 |
| The sign at the join | at −68.9, 9.5, 8974.9, to −72, 9.8, 8971.6, fov 50 |
| The door of TBS at the end of the bridge | at −75.6, 12.4, 8920.3, to −85, 12.6, 8901.8, fov 66 |
| TBS and the bridge from the south-east | at −8, 14, 8935, to −80, 9, 8890, fov 60 |
| The taxi lane | at −47.5, 2, 8903, to −56, 2.4, 8888, fov 66 |
| Under TBS | at −35, 1.7, 8880, to −62, 3, 8893, fov 70 |
| The join from the air | at −20, 40, 8975, to −80, 8, 8955, fov 60 |
| The footbridge of KT2 from the street | at −190, 14, 9105, to −130, 6, 9040, fov 62 |
| SP15 exit A, KT2 exit A | `near` SP15 or KT2, exit 0, d 11 |
| SP15 hall: the door to TBS | `spot` SP15, from −2.2, 8.5, −3, to −2.2, 8.7, 9.2, fov 70 |
| SP15 platform with the vault | `spot` SP15, from 18, 2.7, 2.2, to −8, 4.4, 1.2, fov 72 |
| KT2 hall: exit A and the door | `spot` KT2, from 0, 8.5, −5.5, to 0, 8.7, 8.5, fov 74 |

- At TBS keep the camera on the south-east side of the front (the line from 54.5, 8833.6 to −85, 8901.8). The block stands on columns: under it one sees columns only.

**Traps, and things that look like faults.**

- A new file in `src/stations/` needs `touch src/stations/index.js` and a reload of the page: the files are found by a glob.
- A line of `links` in `shared/stations.js` belongs to the tile of its first point and gets a floor only 40 m beyond that tile. So the bridge is made of pieces that are cut at z = 9000. A test checks it.
- People stop 0.4 m before the glass of the door of TBS (a wall of 0.08 m stands in front of it). A test that walks to the door must end within 0.45 m, and a walk back must begin 0.7 m inside the end, or the player is pushed into the wall and falls.
- The two covered ramps of the map beside the tower end in the air at the new bridge. They are left as they are.
- The covered path of the map on the ground under the footbridge of KLIA Transit cannot be dropped (it is not a lifted road). It stays.
