# Bandar Tasik Selatan (SP15, KT2) and TBS: hand-over

B9, 25 and 26 December 2026. What it looks like and where it differs from the real place: [docs/places/bandartasikselatan.md](../places/bandartasikselatan.md).
Branch `place-bandar-tasik-selatan`, cut from `main`. No pull request was opened (the order of the lead).
**This place rests since 26 December 2026, because of [issue 61](https://github.com/umunero/klang-valley-3d/issues/61).** What is missing and the next step: the end of the places page.

## What is in it

| File | What |
| --- | --- |
| `src/stations/bandartasikselatan.js` | The LRT station SP15: `shell` (the platform vault), the bridge to TBS, TBS with its canopy, the piers (`far`), the post and the bus stops (`near`), one door in the hall (`doors`) |
| `src/stations/bandartasikselatanerl.js` | The KLIA Transit station KT2: `shell` (grey vaults), the footbridge and its piers (`far`), a post and two signposts (`near`), one door (`doors`). One station has one look, so this is a second file |
| `src/stations/bandartasikselatan/plan.js` | Where things stand, in metres of the world: the lines of the bridges (a test compares them with `shared/stations.js`), the piers, the doors, TBS. No looks in it |
| `src/stations/bandartasikselatan/bridge.js` | The covered bridge, made of straight pieces with mitred corners, its piers, and `hang()`: a sign that hangs under the roof with a board on each face |
| `src/stations/bandartasikselatan/tbs.js` | The block of TBS, its entrance, its canopy, the taxi lane (`taxi()`, in `near`) |
| `src/stations/bandartasikselatan/vault.js` | The barrel vault over a platform, with columns (both stations use it with other colours) |
| `shared/stations.js`, entries `bandartasikselatan` and `bandartasikselatanerl` | Exits, `hide`, `style`, `drop`, `cut`, `move` and the `links`; before the entry `klia-t1` |
| `tests/bandartasikselatan.test.js` | 12 tests: exits, the guide's ways, doors, links, piers, the walks over the bridges |
| `docs/places/bandartasikselatan.md`, this file | |

No file in `src/transit/`, `src/world/` or `src/core/` was changed. In `src/stations/` only new files.

## The bridge network, for the walk between the stations (job 7)

World metres: x east, z south. "Over the ground" is the height of the floor over the terrain, "a.s.l." is the level of the floor in the game (terrain plus that). All floors are 3.2 m wide
with 3.5 m between the walls; the roof is 2.75 m over the floor. The lines are in `plan.js` (`LRT_BRIDGE`, `ERL_BRIDGE`).

**The bridge of the LRT** (from the door of the hall to the door of TBS, 174 m):

| Point | x | z | Over the ground | a.s.l. | Along (m) | What |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | −41.7 | 9036.4 | 7.52 | 54.13 | 0 | the door in the north-west wall of the hall of SP15 (u −2.2), level with its floor |
| 2 | −44.1 | 9033.9 | 7.69 | 54.13 | 3 | end of the first leg, which leaves the door at a right angle |
| 3 | −38.8 | 9028.3 | 7.46 | 53.89 | 11 | corner |
| 4 | −32.4 | 9022.0 | 7.19 | 53.62 | 20 | corner |
| 5 | −32.1 | 9017.6 | 7.20 | 53.49 | 25 | corner |
| 6 | −33.6 | 9016.0 | 7.24 | 53.42 | 27 | corner |
| 7 | −40.8 | 9004.5 | 7.49 | 53.01 | 40 | corner |
| 8 | −48.5 | 8996.9 | 7.66 | 52.68 | 51 | the end of the first line (the lines are cut where the next tile begins) |
| 9 | −66.1 | 8977.9 | 7.24 | 51.89 | 77 | corner |
| **J** | **−78.9** | **8964.2** | 6.69 | 51.33 | 96 | **the footbridge of KLIA Transit comes in here from the south-west**, through a gap of 5 m in the south-west wall |
| 11 | −87.8 | 8954.6 | 6.30 | 50.92 | 109 | foot of the first flight of steps (the lowest point, at the tower) |
| 12 | −85.3 | 8952.1 | 8.58 | 53.22 | 112 | top of the first flight (2.3 m up), a landing of 10 m begins |
| 13 | −77.9 | 8944.8 | 8.52 | 53.22 | 123 | end of the landing, foot of the second flight |
| 14 | −75.4 | 8942.3 | 10.70 | 55.42 | 126 | top of the second flight (2.2 m up) |
| 15 | −68.0 | 8935.0 | 10.64 | 55.42 | 137 | the corner at the foot of the tower of the real bridge |
| 16 | −71.4 | 8928.4 | 10.64 | 55.43 | 144 | |
| 17 | −74.7 | 8921.8 | 10.63 | 55.42 | 152 | |
| 18 | −79.9 | 8911.8 | 10.63 | 55.43 | 163 | |
| **TBS** | **−85.0** | **8901.8** | 10.62 | 55.43 | 174 | **the glass door of TBS**, 10.6 m over the ground. The way ends 0.4 m before it |

**The footbridge of KLIA Transit** (from the door of the hall to J, 139 m):

| Point | x | z | Over the ground | a.s.l. | Along (m) |
| --- | --- | --- | --- | --- | --- |
| door | −161.8 | 9066.4 | 7.32 | 51.62 | 0 (the door in the north-west wall of the hall of KT2, u −1.9) |
| | −164.7 | 9063.8 | 7.32 | 51.62 | 4 |
| | −165.7 | 9058.2 | 7.31 | 51.61 | 10 |
| | −164.5 | 9051.9 | 7.29 | 51.59 | 16 |
| | −159.8 | 9044.0 | 7.27 | 51.57 | 25 |
| | −152.2 | 9035.8 | 7.25 | 51.55 | 36 |
| | −117.3 | 9000.0 | 7.10 | 51.44 | 86 |
| | −99.7 | 8981.9 | 6.90 | 51.38 | 112 (the end of the first line; the map's escalator foot lies here, on the ground path under the bridge) |
| **J** | −78.9 | 8964.2 | 6.69 | 51.33 | 139 |

From the hall of SP15 to TBS is 174 m, from KT2 to TBS 139 + 78 = 217 m, and from KT2 to SP15 139 + 96 = 235 m. The slopes along the bridges are under 3 %; the flights of steps are 65 %
(`stairs()` in `shared/stations.js`, the world draws the steps).

**The gates.** Each door of a hall has a gate line like an exit (`gatesOf`): the doors are at u −2.2 (SP15, north-west wall) and u −1.9 (KT2, north-west wall). Walking from a platform to TBS:
platform, stairs, hall, **gates of the door**, door, bridge. The test `tests/bandartasikselatan.test.js` ("people walk from every platform over the bridges to the door of TBS and back")
has the function `viaDoor()`: the way from a door to a platform, made with the same functions as `Stations.way()` (`stairs`, `foot`, `inHall`, `climb`). It is the way that the guide would take
for a door. It walks, in both directions, on both platforms of both stations, with the floors of the bridges put into the test world like a tile does it.

**Signs on the way.** Four boards hang under the roof of the bridges (`hang()` in `bridge.js`): 10 m before the join on the way to TBS ("Straight on: Bus terminal TBS / Left: KLIA Transit"), 6 m after it on the way back ("Straight on: LRT Bandar Tasik Selatan / Right: KLIA Transit"), and one on the footbridge 8 m before the join, with the choice on the way in ("Left: Bus terminal TBS / Right: LRT Bandar Tasik Selatan") and "Straight on: KLIA Transit" on the way back. The guide of C can use the same words.

**Where a walk between the stations changes direction or level:** at J the footbridge from KT2 (heading north-east) meets the long bridge (north-west to south-east) at a right angle, a T:
towards TBS one turns left, towards SP15 right. From the hall of SP15 the floor goes down 3.2 m (under 3 %) to the foot of the stairs at 109 m, and then up 4.5 m (two flights and a
landing) to the level part; from KT2 it goes down 0.7 m and then up the same 4.5 m. The two flights are at 109 to 126 m of the LRT bridge, the landing between them is 10 m.

## Needed from the shared code

Related issues: [35](https://github.com/umunero/klang-valley-3d/issues/35) (ways that begin at a door of the ticket hall), [36](https://github.com/umunero/klang-valley-3d/issues/36) (ticket halls of raised stations),
[37](https://github.com/umunero/klang-valley-3d/issues/37) (small wishes of the places), [52](https://github.com/umunero/klang-valley-3d/issues/52) (two ways from one station: SP15 needs one to KT2 and one to TBS).

1. **Two doors on one wall of a hall of 10 m do not fit, and the guide's foot of the stairs is wrong beside a door.** The gate line of a door is 3.3 m wide (railings at u ± 1.65). At KT2 the
   stairs of the platform on the same wall have their foot at u ±3.6 (`Stations.foot`): exit A (u 1.6) and the door to the bridge (u −1.9) leave 1.45 m between the railing of the door
   and the end wall at the west stairs, and the guide's foot of the stairs, u −3.6, is 0.05 m from the railing, so nobody can walk to it. The test turns to the stairs 0.4 m farther out. For the
   guide's ways to doors the foot has to be at `door.u ± (RAIL + 0.4)` where the stairs are beside the gates. At u −2.8 (4.4 m from exit A) the stairs would be shut in: the
   railing at u −4.45 stands in front of their mouth. A better solution: doors of bridges **without** gates (the real concourse is open towards the bridge; the gates stand
   between it and the platforms), like the doors that `passage.plan.doors` makes.
2. **The guide leads to exits only.** `Stations.way(s, exit, platform)` uses `s.exits[exit]`; doors of the file (`file.doors`) have gates (`gatesOf`) and openings (`doorsAt`) but no way.
   "To: TBS" and "From: TBS" need a place for the planner (the door of TBS, `TBS.door` in `plan.js`) and ways to it; the bridge is walkable (checked in the game) and the way
   from a door to a platform is `viaDoor()` in the test. **Job 7.**
3. **A link belongs to the tile of its first point, and a person finds its floor only 40 m beyond that tile** (`Solids.floor`: `lx < -40 || lz < -40 || ...` skips the tile). The first version of the LRT bridge
   started at z 9036 (tile row 9) and ended at z 8954 (row 8): at z 8960 people fell through the floor. `mend()` should cut a link line where it leaves the tile, or `floor()` should look
   farther (the margin of 40 m is not even the width of a bridge over a wide road). Here the lines are cut by hand, and a test ("people walk from every platform...") checks that every line stays within 35 m of the tile.
4. **A ground path with a roof cannot be dropped.** The map has the footbridge of KLIA Transit as a covered path on the ground (flag 4, not lifted), from the foot of exit A to the foot of the escalator.
   `drop` only knows lifted roads. It stays under the new bridge (a path in the shade). Same for the escalator itself, which only `move` can bring up to the bridge.
5. **`move` cannot lower a point to the ground.** A lifted point needs a height above zero to be moved. Nothing here needs it, but the ramp of TBS (map) ends in the air at the new bridge and would need
   to be shortened or dropped. It is left alone (see below).
6. **One station, one file, one `shell`.** The `shell` tools (`roof`, `deck`, `legs`) have no station id, so KT2 has its own file with only `id`, `x`, `z`, `r`, `shell`, `doors`, `far`, `near`. It works, but
   the two files share their helpers in a folder of the first. A `parts` for station files (bridge, vault, pylon) would help the next place that has two stations.
7. **Hall of 10 m.** The ticket hall of a station on the ground is always 10 m long (`hall.u` 5), with stairs on both walls at both ends. A real concourse is bigger and has its own shape: KT2 is a
   concourse on a bridge over the tracks, SP15 a white concrete structure over the platform. A `hall` of its own for ground stations (as for stations below ground) would show it.

## What the next person should know

- **The map's ramps at the tower of TBS.** The map has two covered ramps (`[0, 8901.6, 0] [-7.4, 8905.3, 0] [-68, 8935, 10.8]` and `[-74.7, 8921.8, 10.8] [-42, 8905.9, 5] [-10, 8890.3, 0]`, 16 % steep): they come
  up from the car park and end in the air beside the bridge at the corner of the tower and in the middle of the level part. They are in the map for a reason (the real bridge has a ramp for
  wheelchairs and trolleys), but there is no door in the wall of the new bridge for them: people can walk up the ramps and stop at the glass. If you look at it, the gap in the wall of
  the bridge at J (`gaps` in `bandartasikselatan.js`) is the way to do it.
- **The tower** (a round glass tower with stairs and lifts at the corner of the real bridge) is not built. The map's ramps run right there.
- **The glass door of TBS does not open.** A wall of collision stands 0.08 m in front of the glass (`entrance()` in `tbs.js`). The guide's way ends there.
- **KT2's second entrance** (OSM (−114.1, 8979.0)) is on a ground path that ends under the footbridge, 12.4 m south-south-east of the bridge. A flight of stairs from the bridge to it is not built.
- **The vault** (`vault.js`) is a polyline of 8 pieces (4 when `t.plain`) with tubes as arches. It stands beyond the ticket hall only (the hall is a bridge over the tracks).
- **Heights.** SP15 is 54.13 m a.s.l. (hall floor), KT2 51.62, the foot of the tower 50.92, the door of TBS 55.43. Everything between the known points is a guess (see the places page).
- **`npm run data:build`** would make the map files again. If the data of the map changes, check that the 18 pairs in `drop` of the entry `bandartasikselatan` are still the first two points of the same footways, and
  that the escalator `[-99.7, 8981.9, -86, 8970.3]` is still there (it must stay).
- Joining: `shared/stations.js` has two more entries before `klia-t1`. If another branch also adds one there, keep both and put `  },` and `  {` between them.

## Checked

- `npm test`: 997 tests pass (26 December 2026). `npm run build`: passes.
- The checks of all stations (`all.mjs`, same day): SP15 and KT2 are named only once each, in "signs with something in front of them", and with the other stations that have the same
  look of the line (the signs of the line, 12 stations of the Ampang look, 5 of the KLIA look): nothing of their own, nothing new. No flicker, loose part, train, walk-through, house or stairs finding at the two.
- In the game (the built-in browser, port 5189): both stations, both platforms with the new roofs, the halls, the bridges by day and by night on "high" and "lowest" (from the street, from the air, from
  inside), TBS from the south-east with its plate; the player walked the whole way SP15 door → TBS door, KT2 door → J → TBS door and back (the heights of the floor met at every point).
- Not checked: a real phone, Safari, Firefox, `npm run check:devices` (by order of the lead), the pictures of `look.mjs` (the hidden Chrome).
