# Stations with a look of their own

Every file here is one place: a station, or several side by side, with the street in front and the malls around
(except `index.js`, `boards.js` and `parts.js`). The game finds a file by itself. So several people can work on different
stations without changing the same file. `bukitbintang.js` is the example.

**1. What the map has wrong** goes into `SITES` in `shared/stations.js`: the codes of the stations, the real exits, buildings
and steps to leave out, bridges the map lacks, paved ground, a circle without green strips (`town`). The comment at the top
explains each. This changes the city, the map and the ways of the guide together. Its `id` is the `id` in the file here.

**2. The file** exports all of this; leave out what the station does not need:

```js
export default {
  id: 'example',
  x: 0, z: 0, r: 150,                // middle and radius of everything it builds, in metres of the world
  bare: [[x, z, x, z, width]],       // strips where no trees may grow
  boards: { mall: { text: 'Name', back: '#0a7', w: 512, h: 96 } }, // all names, see boards.js
  *far(t) {},                        // seen from far away: fronts and names of malls, roofs of bridges
  *near(t) {},                       // only close by: bus stops, yellow paving, motorbikes, stalls
  // Stations below ground:
  entrances: { stone: 0x2d2e31, A: { w: 2.2, build(t) {} } }, // by the name of the exit; w: half the width
  room: { wall: 0x9c1510, floor: 0xc9c7c2, ceiling: 0x25272b, thick: 0.13, *build(t, { p, F, R, end, level }) {} },
  seat: 0x33363b,                    // colour of the benches
  // Raised stations: more doors in the ticket hall, for bridges.
  doors: [{ u: -18.4, side: 1, board: 'mall' }],
};
```

`far` and `near` must both be there, and an own `entrances` needs every exit of the station.

**`t`** has `b` (a `Build`, see [the landmarks](../landmarks/README.md)), `g` (the same for glass), `plain` (a weak device:
build less), `wall(x0, z0, x1, z1, low, high)` (what people bump into) and `part(name)` (a board). `yield` now and then: the
game goes on with it at the next picture. Import only what needs no three.js, so that the tests can build it too.

**Positions**

- `far`, `near`: metres of the world, y above sea level. `t.ground(x, z)` is the height of the land. Pavements lie up to
  0.15 m above it.
- `entrances`: x runs down the stairs, z to the right, y = 0 is the ground at the exit. The stairs lie between x = -3.3 and 3.8
  and are there already, with low walls up to 4.5. `t.high(x, z)` is the height of the land.
- `room`: along the platform, across it, and up from the rails, as in `shared/station.js`. `p` is the platform, `F` its
  floor, `R` the ceiling.

**`parts.js`** has pieces for all stations: `crystal` (glass entrance), `pylon`, `signpost`, `tactile` (yellow paving),
`busStop`, `motorbikes`, `stall`, `covered` (roof over a bridge), `clad` (a new front for a building), `nameOn` (a name on a
wall), and `standing`, which turns a piece.

**Afterwards** `tests/stations.test.js` checks every file: not too heavy, less on weak devices, boards without overlaps. Add
tests for exits, bridges and things in the street, as for Bukit Bintang. Then look at it by day and night, on the level
"lowest" too, and walk every way.
