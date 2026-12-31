# A kit for streets that look real

Shapes for the fronts of houses, the ground and the things in front of them, all made by code: no photo, no model of others. Made for [Jalan Panggong](../../../docs/places/jalanpanggong.md), used again for [Jalan Sultan](../../../docs/places/jalansultan.md) and [Jalan Hang Lekir](../../../docs/places/jalanhanglekir.md),
meant for every other street. The goal is [job 15](../../../docs/NEXT.md#15-buildings-and-an-avatar-that-look-real).

- **`shapes.js`**: a frame for each front (`facing`), walls with openings, mouldings, ledges, columns, shutters, windows with a straight head (`pane`) or a round one (`arched`), roofs of clay tiles (`tiles`) or metal sheets (`tin`), soft round fields of colour for a painted wall
  (`curved`), and the way from a place of the world to the metres of a front and back (`local`, `place`).
- **`roof.js`**: the tile roof of a low house with its eaves (`roof`), and the round ends of its tiles from close by (`edge`).
- **`ground.js`**: pavements that follow the ground (`lay`, `sides`), ground in any other shape (`patch`), a strip along a line with corners (`border`), a step in the pavement (`curb`), kerb stones where the city has none (`stones`), paint and small stones on the road
  (`onRoad`). How high it lies may also be a function of the place, `up(x, z)`, for a pavement that slopes.
- **`things.js`**: air-con boxes, pipes, wires, awnings, lanterns, lamps, heads of pillars (`capital`), bars before windows with rings or without (`bars`, `grille`), signs, pots and boxes for plants, plants, trees.

Some have a word for a special case: `aircon` with `bare` stands on something else and has no bracket of its own, `awning` with `wavy: false` has a straight hem, `column` with `sides` leaves out a side that nobody sees, `pane` with `glass: null` is only a frame, for a
picture in the place of the glass.

## How a street is made

1. **Photos and numbers first,** in `docs/places/<street>.md`, then a simple drawing for the owner. Nothing in 3D before their yes.
2. **`SITES` in `shared/stations.js`:** the real heights (`tall`), the bodies of the city set back behind the fronts (`corners`), the road (`broad`, `roads`), the pavement that the file lays itself (`floors`). It carries
   the traveller by itself, see the positions in [the README of the stations](../README.md). For the ground there are also `paved` (squares and yards that the map leaves bare, and strips of grass between a kerb and a house; it costs no triangle), `stones` (a crossing of small stones), and `unlit` with `lit` (lamps of the city that go, lamps of the file
   that light the ground).
3. **One file for the place** and a folder with its name, see [the README of the stations](../README.md). [panggong.js](../panggong.js), [jalansultan.js](../jalansultan.js) and [jalanhanglekir.js](../jalanhanglekir.js) are the examples. `codes: []` when it is no station.
4. **A frame for each front:** `facing(t, front, (o) => …)`. In it `x` runs along the front from its left end, `y` up from the pavement, `z` out to the street. `o.wide` is how long the front is.
5. **`far` gets everything that one sees from the other end of the street,** also the boards with names. `near` gets what is smaller than a hand, and it is added to `far`. `o.plain` is a weak device: less of all, and it draws nothing in `near` but the
   ends of the roof tiles.
6. **Write a test for the street** with the helpers of [tests/shapes.js](../../../tests/shapes.js), as in `tests/jalansultan.test.js`: `cutBoards` finds what goes through a sign, `holes` walls that one sees from behind, `covered` walls of the city
   that come through the side of a house, `painted` windows and signs that lie behind their wall or inside a house of the city, `stands` ground above or below the feet; `flicker` of `scripts/stations/faces.js` finds two surfaces in one plane. Each for strong and
   for weak devices.
7. **Compare with the photos from the same places,** by day and by night, and look at it once on the level "lowest".

## What to know

- **`plate(b, ring, holes, …)` is the wall.** Every hole gets sides of its own (`deep`), darker towards the back; `reveal` draws such sides alone. `opening(x0, x1, y0, y1, rise)` makes a hole, with `rise` its head is round. A ring and its holes must not touch each other.
- **Light in the corners** comes from `soft` and `strip`: a colour that is darker at one edge. It costs nothing. `niche` is a balcony or an open shop with it.
- **A wall at another angle:** `beside(o, [x, z], [x, z], (s) => …)` gives a frame for it, seen from outside: `s.wide` long, from its left end.
- **Shadows:** the sun draws only what turns its back to it. A single plate over a walkway throws none, so there is a second one that nobody sees at least 0.5 m above it.
- **Surfaces for it** in `KIND` (`src/world/build.js`): `brick` (rows of long and of short ends in turn, `tint`: how much of its paint is gone), `clay` (roof tiles), `plaster` and `mosaic` (`tint`: streaks of rain; 0.3 to 0.4 is enough), `peeled` (a wall that
  nobody has painted for many years, `tint`: how much of the paint has come off; the plaster below has its own colour), `room` (a pane with a room behind it, `tint`: how bright after dark). Their numbers begin at 100, because 20 to 99 belong to the
  landmarks. A further one goes on from there.
- **Never two surfaces in one plane.** They flicker when somebody walks past, and a picture that stands still does not show it. Put one of them 1 cm before the other. The test looks for it.
- **A thin dotted line on a wall** is the edge of something behind it that sticks out by a hair, such as a ceiling. Whatever lies behind a wall ends a few centimetres before its plane, not in it.
- **Single dots that come and go on a long wall** are a seam: two plates meet in one plane but have their corners at different places, and what lies behind shines through. Make one plate of them, or put a strip of the same colour 2 cm behind the seam.
- **Not only what the file makes hides something:** behind the fronts stand the plain bodies of the city, and their made-up windows and shops are painted on their walls. A plate 5 cm before such a wall hides them, see `panggong/lane.js`. The test knows these
  bodies as well.
- **On weak devices holes have no sides** (`deep: 0`), so what lies in them has to lie close behind them and a centimetre larger than they are, or one looks past it into the sky.
  Cheaper is a wall without a hole and the window 1.4 cm before it. Its glass lies 1 cm behind the frame then; with 3 cm, as on strong devices, the wall hides it.
- **A face is seen only from its front.** Whoever looks at its back sees through the house, mostly at an end that nobody thought of: the last tile of a roof, the end of a walkway, the underside of a ledge. Draw these sides too. The
  test looks around with rays (`tests/rays.js`) from the pavement, the walkway and the road, and names the house where it meets a back.
- **`night`** is the light of lamps nearby. Walls of houses take about 0.2, signs 0.6. With 0.4, as in a station, a house looks as if somebody lights it.
- **Leaves** are painted on see-through pictures. The file needs `cut: 0.6` and `...LEAVES` among its `boards`. `card` puts one up, `tree`, `bed`, `palm` and `bamboo` are made of them. They get their light from above and have no lamp of
  their own, unlike a sign. A picture on something else that is no sign gets `true` at the end of `board`. The same `cut` makes letters without a board behind them: their `back` is the colour of the ink with `33` at its end.
- **The same thing looks the same every time:** whatever looks like chance comes from `dice(seed)`.
- **Not too bright, not too even.** The first try was wrong every time in the same way: too blue, too red, too green, streaks like wood. Lay the photo beside it.
