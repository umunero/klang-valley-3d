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
| [lay.js](lay.js) | Only numbers: `lay(shape)` works out where every step of a flight of stairs or of an escalator lies, and where its slope changes |
| [flights.js](flights.js) | `*escalator(t, { foot, top, y0, y1, … })` and `*stairs(…)` that people really walk on, with what is closed below them. With `bare: true` an escalator is only steps, glass and handrails: the station draws its sides and what one sees from below itself, as in [bukitbintang/under.js](../bukitbintang/under.js). Strong devices also get a small light beside every step, and in the round ends of the glass a steel knob |
| [climb.js](climb.js) | Only numbers: `climb(row, hall)` makes a whole way from the hall up to the street out of one row of a plan, see [below](#from-the-hall-up-to-the-street) |
| [ways.js](ways.js) | `*wayUp(t, hall, way, …)` draws such a way below the ground: its stairs and escalators, walls, ceiling and lamps. A `way` comes from `climb.js` |
| [heads.js](heads.js) | `heads(t, openings(t.ways), { x0, x1, w, … })` draws what lies around its upper end, between the glass walls in the street: the level floor, low walls around the openings, and the white wall that says where they lead. `stoop(t, { x0, w })`: a low step before the door, and a second one where the street lies lower |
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

## From the hall up to the street

At most stations below the ground the stairs in the street end in the dark, and one stands in the hall. Where the plan of a station has its ways up as whole ways, one walks on instead. So far that is only
Bukit Bintang. A row of `EXITS` in [its plan](../bukitbintang/plan.js) says where a way begins in the wall of the hall, where it leads, what lies side by side in it (`lanes`), how many steps each flight has,
how high the street is there and where the glass house stands. All else follows from it:

| Who asks | What for |
| --- | --- |
| `src/transit/walks/bukitbintang.js` | the parts and points of the walk: `out` (the stairs) and `house` (the floor above), with `top`, `line` and `peeks` |
| `src/transit/stations.js` | `holeOf()`: the opening in the ground. `tunnelOf()`: where the way lies close below it. `entranceOf()`: where the house stands. Both worlds are there on these stairs |
| `src/transit/inview.js` | the opening in the ground and the mouth in the wall of the hall: a world whose opening is not in the picture is not drawn, only its shadow is (`src/world/without.js`) |
| `wayUp()`, `heads()` and `stoop()` | what one sees |
| `shared/stations.js` | has the places of the entrances once more, because the tools for the map know no plan. A test compares them |

- The ways are drawn in meshes of their own, one set for each entrance (`way` of the `room` of a station). They show with the rooms below, and from the street when somebody is near.
- All that opens the ground has to be known before the first tile of the map is made. So `climb.js` and `lay.js` come with the page and must not load three.js. What draws comes with the file of the station.
- In a glass house nothing of the map may lie: `cutWays()` takes out the pavement as well.
- At its edges the ground of a map tile hangs down 25 m like a curtain. Where the street is drawn too it would stand in the hall like a brown wall. So the walk also says where its hall is (`hall`, from where to where
  along and across the station), and `coverHall()` in `src/transit/stations.js` ends the curtain right below the ground there.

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

Tests: `tests/open.test.js`, `outline`, `flights`, `hall-ways` (every step of all ways up to the street), `fittings` (also for `wallside.js`, `shops.js` and `strips.js`) build each block alone in an empty world
([tests/stage.js](../../../tests/stage.js)), `concourse` the whole hall of Bukit Bintang, `hallmirror` its mirrors.
