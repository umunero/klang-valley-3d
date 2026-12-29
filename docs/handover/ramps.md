# Ramps, footbridges and stairs have sides from the ground on (29 December 2026)

The lowest piece of many ramps and footbridges hung in the air like a sheet of paper: no sides, no rail, and one looked through under it. `raise()` in `src/world/roads.js` left out every
piece that has one end on the ground. Now the sides and the rails begin where the way leaves the ground, in the whole city. The map files are the same as before: it is done when a tile is built.

With this the second point of "The feet: open" in [job 16](../NEXT.md#16-faults-in-the-streets-of-the-whole-city) is done.

## What it brought

Looked at from both sides, every 25 cm, half way between the ground and the road. "Before" is the city with [pull request 122](https://github.com/umunero/klang-valley-3d/pull/122).

| Within 3 km of the centre, sides below which one looks through | Before | Now |
| --- | ---: | ---: |
| Ramps of roads, of 20,298 m | 1,888 m | **100 m** |
| Footpaths, footbridges and stairs, of 9,123 m | 2,055 m | **60 m** |
| On weak devices: ramps of roads | 1,871 m | 78 m |
| On weak devices: footpaths, footbridges and stairs | 2,055 m | 49 m |
| From far away: ramps of roads, of 19,770 m | 2,611 m | 92 m |

The 24 largest places of the rest were looked at on pictures. One sees no hole there: they lie at the inside of corners, or the side of another road stands there.

The price, in 144 tiles within 6 km: 1.8 % more triangles for the streets of a tile, 8 % more for those that are seen from far away. The streets of a tile take about 44 ms instead of 40, of about 175 ms for
the whole tile, in the background.

## How it works

All of it is in `src/world/roads.js`.

- **The rail rises with the way.** It begins with nothing at the foot and has its full height where a road is 46 cm and a footpath 58 cm above the ground. `raise()` puts a point of its own there, for the
  rail only.
- **For the body** the sides begin at 15 cm (`OVER`). Below that one steps over them, so one gets on to a foot from the sides, too. The guide knows the same number, see `src/world/ways.js`.
- **The rail is open** where it was open before, see `gate()`, and at three more kinds of places:
  - `walked()`: a footpath on the ground leads over an edge that is not higher than a step (`STEP`, 40 cm). Not one that runs along it.
  - `shared()`: two or more raised footpaths come down to the same foot. With rails from the ground on, each would close the way on to the others.
  - `HUMP`: a footpath that is down again without being higher than 55 cm has sides, but no rail. Without that rule a rail stood in front of door C of Masjid Jamek.
- **Where a rail ends at an opening** its end is closed now, also at the rim of a raised junction: `stump()`. Before, one looked into it.
- **At a sharp corner** the steps turn as on real stairs: `corners()`. A footpath is cut square between its corners. So close to the inside of a sharp one its edge ran back a bit, and steps, side and rail stuck out
  over the steps before or behind it. There it is cut from the inside of the corner through the middle now. That touches 817 places of 621 footpaths in the whole map, of 6,691; everywhere else the cut is square
  as before, also at the end of a way and on the outside where it has an opening.
- **Steps, sides, rails, the underside and the wall across** take their edges from one function, `rim()`. So nothing stands open between them.
- **Where the solid part ends** (`SOLID`) a wall stands across below the way, `front()`. It goes from one edge to the other as they are drawn. Before, it was square, and beside a corner or in a bend one looked in
  beside it, up to 60 cm wide.

## When you change something

- `h` is the height of the middle above the ground there. On a slope the ground at the edge can be higher or lower: the sides go 40 cm below the lower one of the two.
- A way that goes down to the ground and up again has a foot in the middle of its line. `landings` counts it twice, that is right: there are two flights.
- `trails` and `landings` only know the footpaths of the tile itself, not those of its neighbours. At the borders of tiles no fault from that was found.
- Doors of stations: `tests/exits-clear.test.js` fails when a rail stands in front of one. `cutWalls()` in `src/world/cut.js` takes away what lies over the stairs of a station, but not that.

## What is left

- **Some feet cannot be reached**, because a house or another road of the map stands right in front of them. That was so before at 56 ramps and 38 footbridges or stairs of the whole map, of 13,165. Eight more could
  only be reached through their open side: -7964, 8294; -5916, 4517; 5710, -5836; -7132, -9298; -1316, -1493 (spiral stairs); -33503, 15227; -6544, 5383; -90, 1611. Only
  the last one is close to a station, 160 m from Imbi, and other stairs are 40 m away. All others are over 350 m from one.
- **At Titiwangsa** a column of the station stands at the foot of the stairs at -1820, -1698. One still gets up beside it.
- **At Putra Permai** the map lifts a covered path to 4 m, and it runs into the side of the station's own stairs at -5650, 19334. That is older. The stairs of the station are free.
- **Raised ways that end in the open.** Some ways of the map end above the ground, and nothing goes on there: mostly paths about 50 cm high, as at 786, 1619; -1145, -227; -1161, -175; -1352, -1843, and two roads
  1.8 m high at -247, -284 and -259, -280. One looks in below their end. That is older.
- **Feet in the steps.** At a sharp corner of stairs the drawn steps are not exactly as high as the floor that one walks on, because a piece that turns is drawn from two triangles: in the middle of a right-angled
  corner up to 40 cm. That is older, too. A point more in the middle of such a piece would help.
- The first point of "The feet: open" in job 16, shoes in the ground at five stations, is another fault and still open.

## Checked

- `tests/ramp-sides.test.js` guards it: with made-up roads, footpaths and stairs on flat ground, on slopes and over a fold of the ground (sides, rails, getting on at the foot, not through the sides, openings, ends of rails, sharp corners, the end of the solid part),
  also from far away and as weak devices see them, and with six tiles of the city.
- Somebody walked on to every ramp, footbridge and stairs of the whole map from the foot, 13,160 ways, with the walls that stop the avatar, before and after.
- Around all 175 stations: every place that one can walk to from an exit, before and after. `npm run check:stations` shows nothing new.
- Pictures of 28 views before and after, by day, by night and as weak devices see them: `node scripts/look-town.mjs scripts/views/ramps-town.json --out=check-results/ramps.jpg`. More words for it stand in that script.
  The 65 views of [junctions.md](junctions.md) and [bends.md](bends.md), too.
- **Not checked:** a real phone, and how smooth it is. There is no graphics chip in the cloud.
