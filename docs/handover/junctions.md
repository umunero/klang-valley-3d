# No grass in the road at junctions (28 December 2026)

Where three or more roads meet, each of them stays back from the middle (`ta` and `tb` on the map), and between their ends lies the surface of the junction. That surface only went
from corner to corner of the roads, by the angle in which they leave. A road that leaves close beside another one, or begins too close to the middle, cut a notch into the road
beside it, and the grass showed there. Now every road goes on to the middle as wide as the one that goes on from it. The map files are the same as before: it is done when a tile is
built.

It goes with [bends.md](bends.md): that is about the places where only two pieces meet.

## What it brought

Counted in the finished shapes of the whole map: 2,835 tiles, 281,593 junctions where three or more roads meet.

| | Before | Now |
| --- | ---: | ---: |
| Junctions with ground in the road | 9,672 | **63** |
| of them over 1 m² | 6,394 | 4 |
| of them raised | 588 | 2 |
| of them within 3 km of the centre | 583 | 8 |
| Corners between two pavements where the pavement stops, of 1,230 within 3 km | 878 | 82 |
| Raised junctions with a step of over 25 cm on the way to a road, of 1,139 within 6 km | 269 | 37 |
| Ways out of raised junctions where one falls over 60 cm, of 23,112 within 6 km | 2,120 | 189 |
| Places beside raised roads where one falls over 60 cm, of 76,690 within 2 km | 1,588 | 280 |

It costs little: 6 % more triangles for the streets of a tile, and about 10 ms more for each tile, in the background.

## How it works

- **`src/world/junctions.js`** only works out shapes, it draws nothing. `armOf()`: where a road of a junction ends, and in which direction it leaves. `surfaceOf()`: the triangles of the
  surface, all from the middle on. `rimsOf()`: its outer edge where no road goes on, for pavements and rails.
- **A way through:** each road and the one that goes on from it most nearly straight are one way. On both sides of it the surface is at least as wide as the narrower one of the two.
  In a bend the corner at the outside is square, or round where another road leaves there.
- **Only what is needed:** a triangle is added only where ground would show without it. Beside ramps each one more would be a step.
- **The thin green line:** the surface lay 1.2 cm higher than the roads, so from the street one looked through under its edge at the grass, at every road of every junction. Now
  both have the same height where a road ends (`more` in `buildRoads()`), and only the rest of the surface lies higher.
- **Where the ground changes its slope** (`creased()`): the ground is made of triangles of 62.5 m, and the surface bends where it does. The end of a road is one straight line, also
  there. So this edge stays straight, and the surface leaves the ground only in its last half metre before a road.
- **Where two raised roads part at different heights** (`stepsOf()`), a small wall of concrete stands between them. Without it one looks through under the higher one.
- **Raised junctions** now have a surface from far away too. Before, there was a hole of up to 20 × 20 m, and a flyover looked broken in two. Their surface climbs and falls with the roads:
  each end has its own height. The floor for walking is made of strips. Where the heights differ, they get narrow towards the middle.
- **Pavements and rails of a junction** (`around()` and `bear()` in `src/world/roads.js`) follow the new edge. Each side decides for itself: more than 6 cm above the ground there is a rail,
  on the ground a pavement. Before, one road that climbs gave the whole junction rails.
- **Rails of raised roads and junctions** end just where another road lies in their way, and go on where it ends (`split()`, `gate()` and `runs()`). In the way is a road that is at most a
  step lower (`STEP`, 40 cm) and not higher than the rail. Before, a rail stood across the other road, or it rose slowly from the floor over up to 60 m, and one could fall down there.
- **`src/world/plants.js`**: no tree and no grass around the middle of a junction, as far as half the width of its roads.

## When you change something

- The triangles of a surface lie on each other in places. One does not see it: its picture hangs on the place in the world, not on the triangle.
- Angles grow clockwise, seen from above. `a` is the left corner of a road's end and `b` the right one, seen from the middle.
- Some roads begin with a kink of a few centimetres. So their direction is taken 2 m further out (`NEAR`).
- The numbers in `more` come from `layer` in `src/world/materials.js`, which lifts each kind of surface by its own few millimetres. Who changes one has to change the other: a test
  compares them.
- Two triangles that share an edge have to get the same new corners on it. That is why `creased()` decides by the edge alone, never by the triangle. Else one sees fine lines of grass
  in the middle of the road, and only from one side.
- Footpaths and their stairs are cut square to their line and looked at every 40 cm, as before. Do not change that: at a sharp corner of stairs the opening for the next stairs gets too
  small (Maharajalela, `tests/footways.test.js`).

## What is left

- **63 junctions still show some ground**, mostly a few centimetres at the edge. The largest place is a roundabout of 4 m at -1308, -236, with a small triangle of grass in it. The other three over
  1 m² (881, 2111; 539, -6329; -17433, 13445) show no grass in the road on pictures.
- **Between two one-way roads** the strip stays as the map has it, also where it is under a metre wide. In a junction it has no kerb.
- **Raised roads that lie too close above each other on the map**, about 60 within 6 km: there a rail or the side of the higher one stands in the lower one.
- **37 raised junctions keep a step of over 25 cm** within 6 km, for example at 3662, 2454 and 3217, -3500: there the map gives their roads different heights.
- **On a steep slope** the ground stands a little higher than the edge of some junctions, for example at -2442, 2184. The end of a road is one straight line, and a raised road lies level across its width.
- **Side streets without a pavement** have a kink of 10 to 30 cm in the edge at some junctions, for example at 4377, -2263 and -3430, -3067.
- Some footpaths of the map lie on a junction. They are still there.

Three older faults of the streets themselves were seen on the way:

- **The ground comes through in the middle of a road** where it has a fold between two points of the map: at 5.7 % of all spots on the roads of the nine tiles in the middle, by up to 58 cm. To see it: -897, 147;
  -146, 771. [Pull request 121](https://github.com/umunero/klang-valley-3d/pull/121) mends it.
- **The foot of many ramps and footbridges hangs in the air like a sheet of paper**, without sides and without a rail. `raise()` in `src/world/roads.js` leaves out every piece that has one end
  on the ground. Within 3 km, 122 pieces of roads and 398 of footpaths end more than 30 cm high like this, 15 and 154 of them over 1 m. To see it: 2735, -130; -2439, -1165; -1943, 1925.
- **Pavements and kerbs on the ground** look only at the points of the map whether another road lies in their way. So they stop too early in many places, and beside 198 roads within 3 km one of them lies on
  the road, for 1,480 m in all (345 roads and 1,673 m before). To see it: 0.4, -171. Pull request 121 mends most of it: there it is 308 m.

## Checked

- `tests/junctions.test.js` guards it, with made-up junctions (up to five roads from all directions, different widths, raised, ramps, over creases of the ground, close together, trees) and with real tiles, also as
  weak devices see them. With the old code all 15 tests fail.
- Pictures of 40 views before and after, eight of them also by night and as weak devices see them: `node scripts/look-town.mjs scripts/views/junctions-town.json --out=check-results/junctions.jpg`.
- **Not checked:** a real phone, and how smooth it is. There is no graphics chip in the cloud.
