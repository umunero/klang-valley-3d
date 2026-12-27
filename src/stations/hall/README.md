# Building blocks for a ticket hall below the ground

For a station that draws all of its inside itself (`whole: true`, see [../README.md](../README.md)). The example is
[../bukitbintang/concourse.js](../bukitbintang/concourse.js): it is called as `above` of the room of its station. Nothing here needs three.js.

All places are `[along the platform, across it]`, in metres. `F` is the floor, `R` the ceiling, `t` what a station gets for drawing. `turn` is where a
thing looks: 0 along the platform, `Math.PI / 2` across it. For a hanging sign it is the way somebody walks who reads its front. Those with a star
are called with `yield*`: they draw in pieces. Every block says in a comment above it what it can do.

| File | What it gives |
| --- | --- |
| [open.js](open.js) | `*open(t, hall)`: floor, walls and ceiling of a hall with any outline. `railing(t, F, from, to)`: glass between steel posts |
| [outline.js](outline.js) | `pieces(rings)` cuts a floor with openings into pieces, `edges(rings, gaps)` gives its walls, `within(rings, u, v)` whether a place is inside |
| [flights.js](flights.js) | `*escalator(t, { foot, top, y0, y1, … })` and `*stairs(…)` that people really walk on, with what is closed below them. With `bare: true` an escalator is only steps, glass and handrails: the station draws its sides and what one sees from below itself, as in [bukitbintang/under.js](../bukitbintang/under.js). Strong devices also get a small light beside every step, and in the round ends of the glass a steel knob |
| [ways.js](ways.js) | `*wayUp(t, hall, { at, dir, half, lanes, rise, … })`: a way to the street with escalators, stairs and daylight. `foot`: so far it is to the first step, with less than 2.75 m escalators stand out into the hall. `flights`: how many steps each flight of the stairs has |
| [fittings.js](fittings.js) | What stands and hangs there: `*gateRow` (across the hall or along it), `overGates` (the yellow plate over the lanes), `*counter` (the round desk), `column` (`under`: before this long side the ceiling is dark, `color`: of its glass, `joints`: so high its panels end), `*machines` (for tickets, in a wall or in a white block that is `deep`), `*vending`, `*kiosk`, `*parcels` (lockers), `standee`, `posts` (with a band between them), `fence` (frames of square steel with glass), `doors`, `fireBox`, `frame`, `hanging` (signs) |
| [wallside.js](wallside.js) | What stands and hangs at the walls: `totem` and `maps`, `*cafe`, `leaf` (a flat white door), `hatch` and `escape` (doors for the fire service and to get out), `gadget` (buttons and boxes), `sheets`, `note`, `fares`, `darkPane`, `banner`, `shutter`, `steelFrame`, `streetLift`, `ledge`, `flag` (a sign that sticks out), `exitLamp` |
| [shops.js](shops.js) | Two shops that one looks into: `*shop` (donuts) and `*teaShop`. `shining()` writes a word in letters of light. Names and goods are ours, not those of real shops |
| [lines.js](lines.js) | Only numbers: the lines that part a hall, rows of gates and fences, across it `{ u, v0, v1 }` or along it `{ v, u0, u1 }`. `areas(plan)`: which rooms hang together without passing one of them. The planner reads it too, so nothing that draws may come into it |
| [strips.js](strips.js) | `strips(t, F, lines)`: strips with grooves for people who cannot see, with a square of dots where they turn or end |
| [plates.js](plates.js) | Boards that paint themselves: `plate(rows, size)` for signs, `list(title, rows, size)`, `nearby(title, places, size)` (what lies near one exit), `notice('lines' \| 'area' \| 'times', size)`. `FITTINGS`: those that the things here ask for by themselves. A board for one station only belongs to the station |

A hall is an object:

- `y`, `high`: its floor above the lower rails, and from there up to the ceiling. `outline`: its corners, one after the other. `openings`: rings in the floor through which one
  sees the platforms. `heads: [{ at, half }]`: where an escalator arrives, the railing around an opening is open there. `railing(t, F, a, c, n)`: the station's own railing,
  `n` is the side of the people. `blocks`: rooms that stand in the hall.
- `floor: { color, kind, shine, tile, long, parts: [{ u0, u1, v0, v1, color, … }] }`. `shine` below 1: it mirrors less of the lamps. `tile`: how long a tile of the calm panels is,
  `long`: how many times longer than wide the other tiles are.
- `ceiling: { color, parts, lamps, lines, beams, outline }`. `outline`: where it ends, if not where the floor does, as over stairs that go up through it. A part is a rectangle or has a `ring`
  of corners, and one with `slats` has beams across the hall, `wide` and `deep`, with their own colour at the `side`. `lines` are strips of light,
  one every `every` metres, with a dark `joint` between two of them.
- `wall: { color, lit, skirting, band, joint, smooth }`. `joint`: how high the thin line between two panels runs. `smooth: [[u0, u1, v0, v1]]`: walls in there have no lines at all.
  `leave: [[u0, u1, v0, v1]]`: walls in there are drawn by somebody else, people only bump into them. `gaps: [{ at, half }]`: where a way begins.

What has gone wrong before:

- **Two faces in one plane flicker.** What lies on a floor needs 4 mm of its own. `scripts/stations/flicker.mjs` on the branch `station-checks` finds them.
- **The guide leads in straight lines** between its points (`src/transit/walks/`), 0.4 m past corners and columns. A thing in such a line stops people, and the test of the walk says where.
  What stands closer to a railing or a wall than that is safe.
- **Names of boards** are shared by the platforms and the hall: the same name twice, and one picture takes the place of the other.
- **The brush keeps its colour.** `b.use(…)` counts until the next `b.use(…)`: a helper that draws a lamp in between makes everything after it shine.
- **The program of the mirror** (Bukit Bintang: [../bukitbintang/hallmirror.js](../bukitbintang/hallmirror.js)) knows the walls, columns, lamps and openings from the plan, but not what stands in the hall.
  Who moves a wall there looks at the picture of the floor and the walls too.
- The board of a sign is as wide and as high as the sign itself (110 dots a metre). `hanging()` stretches what does not fit.
- Weak devices (`t.plain`) get the same places with far fewer triangles. Walls, floors and signs have to be the same there.

Tests: `tests/open.test.js`, `outline`, `flights`, `ways`, `fittings` (also for `wallside.js`, `shops.js` and `strips.js`) build each block alone in an empty world
([tests/stage.js](../../../tests/stage.js)), `concourse` the whole hall of Bukit Bintang, `hallmirror` its mirrors.
