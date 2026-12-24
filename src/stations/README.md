# Stations with a look of their own

Every file here is one place: a station, or several side by side, with the street in front and the malls around
(except the helpers `index.js`, `boards.js`, `parts.js` and `hall.js`; long lists go into `data/`, more pieces of one place into a folder with its name, as for Bukit Bintang). The game finds a file by itself. So several people can work on different
stations without changing the same file. `bukitbintang.js` is the example. Its folder `bukitbintang/` has one file for each place
(`lot10.js`, `sungeiwang.js`, `fahrenheit.js`, `starhill.js`, `pavilion.js`, `crossing.js`), one for the street furniture and one for the
monorail track, `helpers.js` for what they share, and `look.js`, which puts them together. A big station should do the same, so that
two people can build two malls without meeting in one file.

**1. What the map has wrong** goes into `SITES` in `shared/stations.js`: the codes of the stations, the real exits, buildings
and steps to leave out, bridges the map lacks, paved ground, a circle without green strips (`town`), yellow and wide zebra stripes (`yellow`), the real height of buildings (`tall`), footbridges without the concrete shape of the map (`steel`: the file of the station draws them, as `bukitbintang/bridges.js`). The comment at the top
explains each. This changes the city, the map and the ways of the guide together. Its `id` is the `id` in the file here.

**2. The file** exports all of this; leave out what the station does not need:

```js
export default {
  id: 'example',
  x: 0, z: 0, r: 150,                // middle and radius of everything it builds, in metres of the world
  bare: [[x, z, x, z, width]],       // strips where no trees may grow
  boards: { mall: { text: 'Name', back: '#0a7', w: 512, h: 96 } }, // all names, see boards.js
  // A board can also have a picture: paint(g, w, h). `slant: true` makes leaning letters.
  pictures: { front: { w: 300, h: 184, paint(g, w, h) {} } }, // a second sheet, for the fronts of houses, see below
  *far(t) {},                        // seen from far away: fronts and names of malls, roofs of bridges
  *near(t) {},                       // only close by: bus stops, yellow paving, motorbikes, stalls
  // Stations below ground:
  entrances: { stone: 0x2d2e31, A: { w: 2.2, build(t) {} } }, // by the name of the exit; w: half the width
  room: { wall: 0x9c1510, floor: 0xc9c7c2, ceiling: 0x25272b, thick: 0.13, *build(t, { p, F, R, end, level }) {} },
  hall: { y: 16.2, high: 4, look: {}, rooms: [], wells: [], exits: [], corners: [], gates: [], boards: [], marks: [], *more(t, { F, R }) {} },
  seat: 0x33363b,                    // colour of the benches
  // Raised stations: more doors in the ticket hall, for bridges.
  doors: [{ u: -18.4, side: 1, board: 'mall' }],
};
```

`far` and `near` must both be there, and an own `entrances` needs every exit of the station.

**`boards` and `pictures`.** All boards of a file are painted into one sheet of at most 2048 × 2048 dots. A place with many names and
pictures (Bukit Bintang has 136 boards in 87 % of the first sheet) puts the pictures of its house fronts into `pictures`: the same kind
of list, painted into a sheet of its own. It works in `far` and `near`, not in the ticket hall. `t.part(name)` finds a name in either list
and gives **five** numbers: the place in the sheet (left, top, right, bottom, from 0 to 1) and, fifth, which sheet it is (0 for
`boards`, 1 for `pictures`). `t.signs.add(corners, part)` needs all five. Whoever cuts a piece out of a part has to hand the fifth on,
or the board is painted from the wrong sheet. `tests/stations.test.js` watches this. The names must be different in both lists.

**`t`** has `b` (a `Build`, see [the landmarks](../landmarks/README.md)), `g` (the same for glass), `plain` (a weak device:
build less), `wall(x0, z0, x1, z1, low, high)` (what people bump into) and `part(name)` (a board). `yield` now and then: the
game goes on with it at the next picture. Import only what needs no three.js, so that the tests can build it too.

**Positions**

- `far`, `near`: metres of the world, y above sea level. `t.ground(x, z)` is the height of the land. Pavements lie up to
  0.15 m above it.
- `entrances`: x runs down the stairs, z to the right, y = 0 is the ground at the exit. The stairs lie between x = -3.3 and 3.8
  and are there already, with low walls up to 4.5. `t.high(x, z)` is the height of the land.
- `hall`: see below.
- `room`: along the platform, across it, and up from the rails, as in `shared/station.js`. `p` is the platform, `F` its
  floor, `R` the ceiling.

**`hall`** is the ticket hall between the street and the platforms. With it people come up from the platform into the hall, see
which way each exit is, walk there and go up. Without it the escalator asks which exit they want. All places are
`[along the platform, across it]`, `dir` is `[1, 0]`, `[-1, 0]`, `[0, 1]` or `[0, -1]`:

- `y`: the floor above the rails of the lowest platform, more than 7 m above the upper one. `high`: up to the ceiling.
- `rooms`: rectangles `[from, to, from, to]`. Where they touch there is no wall. A fifth item `{ floor, wall, ceiling }` gives
  that room colours of its own. With `ceilingKind` (in `look` or in a room) the ceiling is made of flat panels (`KIND.panel`)
  and not of slats.
- `wells`: escalators down to a platform (`level`). `exits`: escalators up, `name` as in `shared/stations.js`. `at` is the
  middle of the first step, `dir` the way they lead (6.7 m), `way` the corners in front of them for the guide.
- `corners`: places from which one sees into the arms of the hall.
- `gates`: rows of ticket gates across the hall (`gateColor` paints them). `boards`: signs, read by who walks along `dir`; `rear` is for the others, with
  `low` they hang on a wall. `marks`: letters and an arrow on the floor.

**`parts.js`** has pieces for all stations: `crystal` (glass entrance), `pylon`, `signpost`, `tactile` (yellow paving),
`busStop`, `motorbikes`, `stall`, `shopSign` (the name of a shop), `covered` (roof over a bridge), `clad` (a new front for a building), `nameOn` (a name on a
wall), and `standing`, which turns a piece.

`tests/hall.test.js` walks through the hall with the guide. **Afterwards** `tests/stations.test.js` checks every file: not too heavy, less on weak devices, boards without overlaps. Add
tests for exits, bridges and things in the street, as for Bukit Bintang. Then look at it by day and night, on the level
"lowest" too, and walk every way.
