# Building blocks for a ticket hall below the ground

For a station that draws all of its inside itself (`whole: true`, see [../README.md](../README.md)). The example is
[../bukitbintang/concourse.js](../bukitbintang/concourse.js): it is called as `above` of the room of its station. Nothing here needs three.js.

All places are `[along the platform, across it]`, in metres. `F` is the floor, `R` the ceiling, `t` what a station gets for drawing. `turn` is where a
thing looks: 0 along the platform, `Math.PI / 2` across it. Those with a star are called with `yield*`: they draw in pieces.

| File | What it gives |
| --- | --- |
| [open.js](open.js) | `*open(t, hall)`: floor, walls and ceiling of a hall with any outline. `railing(t, F, from, to)`: glass between steel posts |
| [outline.js](outline.js) | `pieces(rings)` cuts a floor with openings into pieces, `edges(rings, gaps)` gives its walls, `within(rings, u, v)` whether a place is inside |
| [flights.js](flights.js) | `*escalator(t, { foot, top, y0, y1, … })` and `*stairs(…)` that people really walk on, with what is closed below them. With `bare: true` an escalator is only steps, glass and handrails: the station draws its sides and what one sees from below itself, as in [bukitbintang/under.js](../bukitbintang/under.js) |
| [ways.js](ways.js) | `*wayUp(t, hall, { at, dir, half, lanes, rise, … })`: a way to the street with escalators, stairs and daylight |
| [fittings.js](fittings.js) | What stands and hangs there: gates, the round desk, columns, machines, a kiosk, a shop, lockers, doors, frames, signs |
| [plates.js](plates.js) | Boards that paint themselves: `plate(rows, size)` for signs, `list(title, rows, size)`, `notice('lines' \| 'area' \| 'times', size)`, `FITTINGS` |

A hall is an object:

- `y`, `high`: its floor above the lower rails, and from there up to the ceiling. `outline`: its corners, one after the other. `openings`: rings in the floor through which one
  sees the platforms. `heads: [{ at, half }]`: where an escalator arrives, the railing around an opening is open there. `blocks`: rooms that stand in the hall.
- `floor: { color, kind, shine, parts: [{ u0, u1, v0, v1, color, … }] }`. `shine` below 1: it mirrors less of the lamps.
- `ceiling: { color, parts, lamps, lines, beams }`. A part with `slats` has beams across the hall. `lines` are strips of light, one every `every` metres.
- `wall: { color, lit, skirting, band }`. `leave: [[u0, u1, v0, v1]]`: walls in there are drawn by somebody else, people only bump into them. `gaps: [{ at, half }]`: where a way begins.

What has gone wrong before:

- **Two faces in one plane flicker.** What lies on a floor needs 4 mm of its own. `scripts/stations/flicker.mjs` on the branch `station-checks` finds them.
- **The guide leads in straight lines** between its points (`src/transit/walks/`), 0.4 m past corners and columns. A thing in such a line stops people, and the test of the walk says where.
  What stands closer to a railing or a wall than that is safe.
- **Names of boards** are shared by the platforms and the hall: the same name twice, and one picture takes the place of the other.
- The board of a sign is as wide and as high as the sign itself (110 dots a metre). `hanging()` stretches what does not fit.
- Weak devices (`t.plain`) get the same places with far fewer triangles. Walls, floors and signs have to be the same there.

Tests: `tests/open.test.js`, `outline`, `flights`, `ways`, `fittings` build each block alone in an empty world ([tests/stage.js](../../../tests/stage.js)),
`concourse` the whole hall of Bukit Bintang.
