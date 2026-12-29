# Ramps, footbridges and stairs have sides from the ground on (29 December 2026)

The lowest piece of many ramps and footbridges hung in the air like a sheet of paper: no sides, no rail, and one looked through under it. `raise()` in `src/world/roads.js` left out every
piece that has one end on the ground. Now the sides and the rails begin where the way leaves the ground, in the whole city. The map files are the same as before: it is done when a tile is built.

With this "The foot of ramps and footbridges" in [job 16](../NEXT.md#16-faults-in-the-streets-of-the-whole-city) is done.

## What it brought

"Before" is `main` with [pull request 135](https://github.com/umunero/klang-valley-3d/pull/135). Looked at from both sides, every 25 cm, half way between the ground and the road.

| Within 3 km of the centre, sides below which one looks through | Before | Now |
| --- | ---: | ---: |
| Ramps of roads, of 20,298 m | 1,888 m | **100 m** |
| Footpaths, footbridges and stairs, of 9,123 m | 2,055 m | **60 m** |
| On weak devices: ramps of roads | 1,871 m | 78 m |
| On weak devices: footpaths, footbridges and stairs | 2,055 m | 49 m |
| From far away: ramps of roads, of 19,770 m | 2,611 m | 92 m |

The 24 largest places of the rest were looked at on pictures. One sees no hole there: they lie at the inside of corners, or the side of another road stands there.

At the corners of stairs something else was wrong, too. On the 6,700 raised footpaths of the whole map, looked at every 20 cm:

| Of 5.1 million places | Before | Now |
| --- | ---: | ---: |
| Where one fell through | 405 | **53** |
| Where the shoes are more than 7 cm in the steps | 16,272 | **132** |
| Where they are more than 7 cm over the steps | 32,867 | 2,477 |
| Where the underside comes up through the steps, of 4.5 million that are high enough for one | 2,444 | **682** |

The price, in 144 tiles within 6 km: 1.7 % more triangles for the streets of a tile, 8 % more for those that are seen from far away. The streets of a tile take about 45 ms instead of 42, of about 170 ms for
the whole tile, in the background. To find the floor below somebody takes up to 0.002 ms longer.

## How it works

Nearly all of it is in `src/world/roads.js`.

- **The rail rises with the way.** It begins with nothing at the foot and has its full height where a road is 46 cm and a footpath 58 cm above the ground. `raise()` puts a point of its own there, for the
  rail only.
- **For the body** the sides begin at 15 cm (`OVER`). Below that one steps over them, so one gets on to a foot from the sides, too. The guide knows the same number, see `src/world/ways.js`.
- **The rail is open** where it was open before, see `gate()`, and at three more kinds of places:
  - `walked()`: a footpath on the ground leads over an edge that is not higher than a step (`STEP`, 40 cm). Not one that runs along it.
  - `shared()`: two or more raised footpaths come down to the same foot. With rails from the ground on, each would close the way on to the others.
  - `HUMP`: a footpath that is down again without being higher than 55 cm has sides, but no rail. Without that rule a rail stood in front of door C of Masjid Jamek.
- **Where a rail ends at an opening** its end is closed now, also at the rim of a raised junction: `stump()`. Before, one looked into it.
- **Close to a sharp corner** a footpath is cut from the inside of the corner through its middle: `cutCorners()`. Elsewhere it is cut square, and close to the inside of a sharp corner the edge would run back a bit, so
  steps, side and rail stuck out over the steps before or behind it. That touches about 600 of the 6,700 raised footpaths of the whole map. At the end of a way, and on the outside where it has an
  opening, the cut stays square.
- **Stairs that turn** rise evenly round the corner, like real ones: `wind()`. One edge is much steeper there than the other. Drawn from two triangles, such a piece had a fold in its middle, up to 60 cm deep. It is
  cut more often now, so that the fold is never deeper than 8 cm. The underside goes round in the same way. Before, it was folded along the other diagonal and came up through the steps, as at -1272, 1365.
- **One walks on what is drawn there.** The floor of a raised way is a list of straight strips, `lifts`. Where a footpath turns, that never fitted: the shoes were in the steps or over them, and at the outside of the
  corner one fell through. There `lay()` tells the triangles that it draws as floor, in the list `tops` that came with pull request 132, and `floors()` leaves the strip out: `turns()`. As with the strips,
  who is inside of the low part of such stairs, because they were not loaded yet, gets on top (`Solids.floor()`).
- **On weak devices a rail is as thin as paper**, and near by its outside stands 2 cm further out than the floor (`rind`). In one plane with it, small bright dots of the floor shone through rails in the shade.
  That was so before, too. The leader mended it.
- **Steps, sides, rails, the underside and the wall across** take their edges from one function, `rim()`. So nothing stands open between them.
- **Where the solid part ends** (`SOLID`) a wall stands across below the way, `front()`. It goes from one edge to the other as they are drawn. Before, it was square, and beside a corner or in a bend one looked in
  beside it, up to 60 cm wide.

## When you change something

- `h` is the height of the middle above the ground there. On a slope the ground at the edge can be higher or lower: the sides go 40 cm below the lower one of the two.
- A way that goes down to the ground and up again has a foot in the middle of its line. `landings` counts it twice, that is right: there are two flights.
- `trails` and `landings` only know the footpaths of the tile itself, not those of its neighbours. At the borders of tiles no fault from that was found.
- Doors of stations: `tests/exits-clear.test.js` fails when a rail stands in front of one. `cutWalls()` in `src/world/cut.js` takes away what lies over the stairs of a station, but not that.

## What is left

- **Some feet cannot be reached**, because a house or another road of the map stands right in front of them. That was so before at 58 ramps and 38 footbridges or stairs of the whole map, of 13,165. Eight more could
  only be reached through their open side: -7964, 8294; -5916, 4517; 5710, -5836; -7132, -9298; -1316, -1493 (spiral stairs); -33503, 15227; -6544, 5383; -90, 1611. Only
  the last one is close to a station, 160 m from Imbi, and other stairs are 40 m away. All others are over 350 m from one.
- **At Titiwangsa** a column of the station stands at the foot of the stairs at -1820, -1698. One still gets up beside it.
- **At Putra Permai** the map lifts a covered path to 4 m, and it runs into the side of the station's own stairs at -5650, 19334. That is older. The stairs of the station are free.
- **Raised ways that end in the open.** Some ways of the map end above the ground, and nothing goes on there. Within 3 km of the centre, away from houses and stations, these are 7 ends of roads (5.8 m high at
  -2335, -1132, 1.8 m at -250, -284) and 11 of footpaths (10.8 m high at -1675, -188 and -202, 1964, 50 cm at -1145, -227). They have no wall or rail across, and one looks in below the low ones. That is older.
- **Where two ways of a footbridge meet** a shoe can still be some centimetres in the floor or over it, and at 28 places a small piece between them has no floor. At 45 places a footpath of the map lies in a ramp or in
  another way, and the underside of that one is above its floor. That is older, too.

## Checked

- `tests/ramp-sides.test.js` guards it: with made-up roads, footpaths and stairs on flat ground, on slopes and over a fold of the ground (sides, rails, getting on at the foot, not through the sides, openings,
  ends of rails, sharp corners, the end of the solid part, stairs that turn), also from far away and as weak devices see them, and with six tiles of the city. `tests/bends.test.js` counts the shoes that are in a
  raised way or over it, and its limits are narrower now.
- A program walked like the avatar on to every ramp, footbridge and stairs of the whole map from the foot, 13,160 ways, before and after. And over 59 stairs whose wall across has moved,
  from one end to the other, up and down in five lanes: of 590 ways 359 were free before, 524 are now.
- Around all 175 stations: every place that one can walk to from an exit, before and after. `npm run check:stations` shows nothing new.
- Pictures of 28 views before and after, by day, by night and as weak devices see them: `node scripts/look-town.mjs scripts/views/ramps-town.json --out=check-results/ramps.jpg`. More words for it stand in that script.
  The 65 views of [junctions.md](junctions.md) and [bends.md](bends.md), too: nothing changed there but the rails at the foot of ramps.
- The leader joined it with the `main` of 29 December, 17:20, and checked again. Of the 478 raised ways within 4 km that begin on the ground 1,013 m of 9,217 m had no side where they are up to 2 m high, now 254 m,
  and within 300 m of a station 111 m instead of 549 m. At the twelve longest places of the rest pictures show no hole: another road lies beside at the same height, or the station has drawn its own sides.
  The avatar walked up and down six stairs at Ampang Park, Pasar Seni, Bandaraya, Titiwangsa, Maharajalela and Bangsar in the real page, and got stuck nowhere.
  `npm run check:stations` shows nothing new, and the views before Lot 10 have about 1 % more triangles, on "medium" and on "lowest".
- **Not checked:** a real phone, and how smooth it is. There is no graphics chip in the cloud.
