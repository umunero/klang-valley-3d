# No grass in the road at junctions (29 December 2026)

Where three or more roads meet, each of them stays back from the middle (`ta` and `tb` on the map), and between their ends lies the surface of the junction. That surface only went
from corner to corner of the roads, by the angle in which they leave. A road that leaves close beside another one, or begins too close to the middle, cut a notch into the road
beside it, and the grass showed there. Now every road goes on to the middle as wide as the one that goes on from it. The map files are the same as before: it is done when a tile is
built.

It is in [pull request 122](https://github.com/umunero/klang-valley-3d/pull/122), joined with the roads of [pull request 121](https://github.com/umunero/klang-valley-3d/pull/121). What 121 mended
stands in [job 16](../NEXT.md#16-faults-in-the-streets-of-the-whole-city), what 122 added at the bends in [bends.md](bends.md).

## What it brought

Counted in the finished shapes of the whole map: 2,835 tiles, 281,593 junctions where three or more roads meet. "Before" is the city with pull request 121.

| | Before | Now |
| --- | ---: | ---: |
| Junctions with ground in the road | 9,326 | **61** |
| of them over 1 m² | 5,935 | 4 |
| of them raised | 584 | 2 |
| of them within 3 km of the centre | 566 | 8 |
| Corners between two pavements where the pavement stops, of 1,230 within 3 km | 71 | 28 |
| Raised junctions with a step of over 25 cm on the way to a road, of 1,139 within 6 km | 52 | 37 |
| Ways out of raised junctions where one falls over 60 cm, of 23,112 within 6 km | 2,127 | 188 |
| Places beside raised roads where one falls over 60 cm, of 76,690 within 2 km | 1,730 | 279 |

It costs little: 1 % more triangles for the streets of a tile, and 7 % for those that are seen from far away, because raised junctions have a surface there now. The streets of a tile take about 33 ms
instead of 24, in the background.

## How it works

- **`src/world/junctions.js`** only works out shapes, it draws nothing. `armOf()`: where a road of a junction ends, and in which direction it leaves. `surfaceOf()`: the triangles of the
  surface, all from the middle on. `rimsOf()`: its outer edge where no road goes on, for pavements and rails. `stepsOf()`: where one of the triangles lies higher than the next one.
- **A way through:** each road and the one that goes on from it most nearly straight are one way. On both sides of it the surface is at least as wide as the narrower one of the two.
  In a bend the corner at the outside is square, or round where another road leaves there.
- **Only what is needed:** a triangle is added only where ground would show without it. Beside ramps each one more would be a step.
- **The thin green line:** the surface lies about 1.5 cm higher than the roads, so from the street one looked through under its edge at the grass, at every road of every junction. Now each road goes on for
  30 cm below it (`UNDER`). Below a raised junction a strip of asphalt does the same, only between the two corners of its road: beside them there may be a lower road.
- **Where the ground changes its slope:** the ground is made of triangles of 62.5 m, and `lay()` cuts all that is flat where they meet. An edge on the ground follows it. An edge at a corner that is more than
  3 cm above the ground is straight, and is lifted only where the ground would come through.
- **Where two raised roads part at different heights** a small wall of concrete stands between them. Without it one looks through under the higher one.
- **Raised junctions** now have a surface from far away too. Before, there was a hole of up to 20 × 20 m, and a flyover looked broken in two. The surface climbs and falls with the roads:
  each end has its own height. One walks on the same triangles that one sees, since 30 December 2026 (`tops`). Before, the floor was made of strips that got narrow towards the middle.
- **Pavements and rails of a junction** (`corners()` and `bear()` in `src/world/roads.js`) follow the new edge. Each side decides for itself: more than 6 cm above the ground there is a rail,
  on the ground a pavement. Before, one road that climbs gave the whole junction rails. How the pavements are cut at the roads: [pavements.md](pavements.md).
- **Rails of raised roads and junctions** end just where another road lies in their way, and go on where it ends (`split()`, `gate()` and `runs()`). In the way is a road that is at most a
  step lower (`STEP`, 40 cm) and not higher than the rail. Before, a rail stood across the other road, or it rose slowly from the floor over up to 60 m, and one could fall down there.
- **Behind the middle of a junction** a road is in nobody's way: `blocked()` knows which ones end in one. Before, the rail between two junctions close together stopped.
- **`src/world/plants.js`**: no tree and no grass around the middle of a junction, as far as half the width of its roads. Nothing grows on streets and paths with a roof either. Both are taken away last, so all
  other trees stay where they are.

## When you change something

- The triangles of a surface lie on each other in places. One does not see it: its picture hangs on the place in the world, not on the triangle.
- Angles grow clockwise, seen from above. `a` is the left corner of a road's end and `b` the right one, seen from the middle.
- Some roads begin with a kink of a few centimetres. So their direction is taken 2 m further out (`NEAR`).
- Two triangles that share an edge have to get the same new corners on it. That is why `halves()`, which cuts for `lay()`, decides by the edge alone whether it follows the ground, never by the triangle. Else one
  sees fine lines of grass in the middle of the road, and only from one side.
- The small walls end 3.2 cm above the road, because `layer` in `src/world/materials.js` lifts a junction by 2 cm, but not concrete. Who changes one has to change the other.
- Footpaths and their stairs are cut square to their line and looked at every 40 cm, as before. Do not change that: at a sharp corner of stairs the opening for the next stairs gets too
  small (Maharajalela, `tests/footways.test.js`).

## What is left

- **61 junctions still show some ground**, mostly a few centimetres at the edge. The largest place is a roundabout of 4 m at -1308, -236, with a small triangle of grass in it. The other three over
  1 m² (881, 2111; 539, -6329; -17433, 13445) showed no grass in the road on pictures of 28 December.
- **The gaps beside raised roads** are closed since 30 December 2026, but for 12 places in the whole map: [road-rails.md](road-rails.md). What stays are steps inside of junctions, where the map gives the roads different heights: 739 of more than
  40 cm in the whole map, 11 of them more than 1.35 m. Where one is more than a metre high, a wall that one does not see stands along it.
- **Between two one-way roads** the strip stays as the map has it, also where it is under a metre wide. Its kerb goes around its end, see [pavements.md](pavements.md).
- **Raised roads that lie too close above each other on the map**, about 60 within 6 km: there a rail or the side of the higher one stands in the lower one.
- **37 raised junctions keep a step of over 25 cm** within 6 km, for example at 3662, 2454 and 3217, -3500: there the map gives their roads different heights.
- **Side streets without a pavement** have a kink of 10 to 30 cm in the edge at some junctions, for example at 4377, -2263 and -3430, -3067.
- **Some footpaths of the map** lie on a junction. Pavements and kerbs no longer lie on a road, see [pavements.md](pavements.md).
- **The foot of many ramps and footbridges hung in the air like a sheet of paper**, without sides and without a rail. Since 29 December 2026 they have both: [ramps.md](ramps.md).

## Checked

- `tests/junctions.test.js` guards it, with made-up junctions (up to five roads from all directions, different widths, raised, ramps, over folds of the ground, close together, trees) and with real tiles, also as
  weak devices see them. With the code of pull request 121 alone 12 of its 15 tests fail.
- Pictures of 40 views before and after, some of them also by night and as weak devices see them: `node scripts/look-town.mjs scripts/views/junctions-town.json --out=check-results/junctions.jpg`.
- **Not checked:** a real phone, and how smooth it is. There is no graphics chip in the cloud.
