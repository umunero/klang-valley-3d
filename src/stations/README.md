# Stations with a look of their own

Every file here is one place: a station, or several side by side, with the street in front and the malls around
(except the helpers `index.js`, `boards.js`, `parts.js` and `hall.js`; long lists go into `data/`, more pieces of one place into a folder with its name, as for Bukit Bintang). The game finds a file by itself. So several people can work on different
stations without changing the same file. `bukitbintang.js` is the example. Its folder `bukitbintang/` has one file for each place
(`lot10.js`, `sungeiwang.js`, `fahrenheit.js`, `starhill.js`, `pavilion.js`, `crossing.js`), one for the street furniture and one for the
monorail track, `helpers.js` for what they share, and `look.js`, which puts them together. A big station should do the same, so that
two people can build two malls without meeting in one file.

**Loaded when needed.** In the built game every file here is a file of its own, loaded before somebody comes near or when the chosen trip
leads there ([transit/late.js](../transit/late.js)). Until then, and without a network, the station has the usual look or that of its line. Nothing to
enter anywhere: [vite.config.js](../../vite.config.js) reads `id`, `x`, `z`, `r` and `bare` of every file when the server starts or the game is
built. So a file has to load in Node, and after a change of these five the running `npm run dev` needs a new start. A helper that is not a place
goes into a folder, or into the two lists of helpers: `vite.config.js` and both files in `files/`.

**1. What the map has wrong** goes into `SITES` in `shared/stations.js`: the codes of the stations, the real exits, buildings
and steps to leave out, bridges the map lacks, paved ground (`paved`, or `brick` for red brick, `stones` for a crossing of small stones, `smooth` for one without stripes), a circle without green strips (`town`), yellow and wide zebra stripes (`yellow`), stripes only between the kerbs (`stripes`), how wide a road is (`broad`), the real height of buildings (`tall`), corners of houses that are wrong (`corners`), ground that the file lays itself (`floors`), street lamps of the city that go (`unlit`) and lamps of the file that light the ground at night (`lit`), footbridges without the concrete shape of the map (`steel`: the file of the station draws them, as `bukitbintang/bridges.js`), footbridges and walks of the map that have a roof (`covered`). The comment at the top
explains each. This changes the city, the map and the ways of the guide together. Its `id` is the `id` in the file here. Where the ground itself is wrong, probably because satellites saw roofs, its points are put right in
`KNOWN` of `shared/terrain.js`, see [docs/handover/heights.md](../../docs/handover/heights.md#where-the-ground-is-wrong).

**2. The file** exports all of this; leave out what the station does not need:

```js
export default {
  id: 'example',
  x: 0, z: 0, r: 150,                // middle and radius of everything it builds, in metres of the world
  bare: [[x, z, x, z, width]],       // strips where no trees may grow
  boards: { mall: { text: 'Name', back: '#0a7', w: 512, h: 96 } }, // all names, see boards.js
  // A board can also have a picture: paint(g, w, h). `slant: true` makes leaning letters.
  pictures: { front: { w: 300, h: 184, paint(g, w, h) {} } }, // a second sheet, for the fronts of houses, see below
  rooms: { way: { w: 508, h: 152, paint(g, w, h) {} } },      // a third sheet, for boards that hang only in its rooms below ground
  *far(t) {},                        // seen from far away: fronts and names of malls, roofs of bridges
  *near(t) {},                       // only close by: bus stops, yellow paving, motorbikes, stalls
  // Stations below ground:
  entrances: { stone: 0x2d2e31, A: { w: 2.2, build(t) {} } }, // by the name of the exit; w: half the width
  room: { wall: 0x9c1510, floor: 0xc9c7c2, ceiling: 0x25272b, thick: 0.13, *build(t, { p, F, R, end, level }) {} },
  hall: { y: 16.2, high: 4, look: {}, rooms: [], wells: [], exits: [], corners: [], gates: [], shops: [], boards: [], marks: [], *more(t, { F, R }) {} },
  signs: { back: '#17305e', ink: '#fff', soft: '#c3d0e6',                 // the boards of the station
    exit: { back: '#f2c417', ink: '#15181d' }, below: {},                 // exit boards; below: other colours for stations below the ground
    words: { Kajang: { to: 'Kajang', small: 'via Bukit Bintang' } } },    // on the boards that say where the trains go, by the end of the line
  seat: 0x33363b,                    // colour of the benches
  colors: { PY20: { wall: 0x5d9d50, seat: 0xcaa56b } }, // in a file for several stations: this one's walls behind the platform, floor, ceiling, benches
  escalator: 0x1c9aa0,               // colour of the sides of the escalators
  // Raised stations: more doors in the ticket hall, for bridges.
  doors: [{ u: -18.4, side: 1, board: 'mall' }], // those to footbridges of the map stand in DOORWAYS in shared/links.js, the ways over them in shared/footways.js
  // A bridge of `links` may come to its door at a slant: the hall closes the slit between the two by itself, with floor, walls and a plate of steel.
  // Raised stations and those on the ground: the building, as people see it from the street.
  shell: { high: 3.4, *roof(t) {}, *deck(t) {}, *legs(t) {}, *ways(t) {} },
  // Where people walk on to another station: how that way looks.
  walk: { legs: { bridge: { wall: 0xdfe1de, windows: [1, 2.6], *inside(t, leg) {} } } },
  // Buses that stand at a platform, see below.
  buses: [{ id: 'higer', how: { number: '751', to: 'SRI MUDA' }, x: 0, z: 0, turn: 0, long: 12, wide: 2.55, high: 3.2, weak: true }],
};
```

`far` and `near` must both be there, and an own `entrances` needs every exit of the station.

**`boards` and `pictures`.** All boards of a file are painted into one sheet of at most 2048 × 2048 dots. A place with many names and
pictures (Bukit Bintang has 136 boards in 87 % of the first sheet) puts the pictures of its house fronts into `pictures`: the same kind
of list, painted into a sheet of its own. It works in `far` and `near`, not in the ticket hall. `t.part(name)` finds a name in either list
and gives **five** numbers: the place in the sheet (left, top, right, bottom, from 0 to 1) and, fifth, which sheet it is (0 for
`boards`, 1 for `pictures`). `t.signs.add(corners, part)` needs all five. Whoever cuts a piece out of a part has to hand the fifth on,
or the board is painted from the wrong sheet. `tests/stations.test.js` watches this. The names must be different in all lists.

**Letters and leaves without a board behind them.** `cut: 0.6` in the file leaves out all dots of its sheets that are clearer than that. A name painted on a wall then has the colour of its ink with `33` at the end as its `back`.
Leaves are painted on clear ground in the same way, see [kit/README.md](kit/README.md).

**Boards shine after dark,** for they are signs. A picture on something that is no sign, such as the grille of an air-con box, gets `true` at the end: `board(t, 'fan', corners, true)`. Then it is as dark as the wall
around it.

**A street without a station** is a place like any other: its entry in `SITES` has `codes: []`. [panggong.js](panggong.js), [jalansultan.js](jalansultan.js) and [jalanhanglekir.js](jalanhanglekir.js) are the examples, and [kit/](kit/README.md) has the shapes for houses that look like the real ones:
walls with openings, shutters, mouldings, tile roofs, awnings, signs, trees.

**`rooms`** is a third list of that kind (the fifth number is 2), for a station below ground with many boards of its own. It is painted only
when somebody comes near its rooms. In `room` such boards go into `t.rooms` instead of `t.signs`: `board({ ...t, signs: t.rooms }, name, corners)`.

**`buses`** stand there and never drive, and nobody sits in them. `pasarseni/hub.js` is the example. `id` is a model in `MODELS` of
[transit/road/shapes.js](../transit/road/shapes.js), `how` what its displays say (see the file of the model), `x` and `z` its middle, `turn` where its
front looks (0 is east, `Math.PI / 2` south), `long`, `wide` and `high` the size of the model. Weak devices show only those with `weak: true`. Nothing of this is loaded
before somebody comes near, see [transit/buses.js](../transit/buses.js). `tests/standing.test.js` watches that they stand on the road, beside the kerb and in nothing else.

**`t`** has `b` (a `Build`, see [the landmarks](../landmarks/README.md)), `g` (the same for glass), `plain` (a weak device:
build less), `wall(x0, z0, x1, z1, low, high)` (what people bump into), `floor(corners)` (what they walk on where it does not lie on the land: a
bridge, or a stair as a slope from its first edge to its last one, with the steps drawn over it) and `part(name)` (a board). `yield` now and then: the
game goes on with it at the next picture. Import only what needs no three.js, so that the tests can build it too.

**Positions**

- `far`, `near`: metres of the world, y above sea level. `t.ground(x, z)` is the height of the land. Pavements lie up to
  0.15 m above it. What the file lays on the land itself carries the traveller by itself: `src/world/underfoot.js` finds it in the drawing. It has to look up, its pieces have to touch
  at their corners, and it lies on average at most 0.36 m above the land. What is smaller than 0.4 m² or narrower than a kerb stone (0.1 m) counts as a thing, not as ground.
- `entrances`: x runs down the stairs, z to the right, y = 0 is the ground at the exit. The stairs lie between x = -3.3 and 3.8
  and are there already, with low walls up to 4.5. `t.high(x, z)` is the height of the land.
  `t.floor(corners)` makes a floor to walk on. An entrance whose opening is in its long side, over a floor higher than the street, has `mouth` in
  `shared/stations.js` (Pintu D of Bukit Bintang): `foot` of the steps, `front`, `inside`, `w`. The guide needs it.
  Where the stairs go on down to the hall in one piece (so far only at Bukit Bintang, see [hall/README.md](hall/README.md#from-the-hall-up-to-the-street)) no stairs are there already, and y = 0 is the level
  floor of the house. `t.ways` says where the openings in it are. `stoop()` in `hall/heads.js` draws the steps before the door, `heads()` all around the openings, and `crystal` calls both as `inside`.
  `t.hold(…)` is a wall that stops only people, not the camera. What lies less than 0.2 m below the ground shines through it, seen from above (`uPush` in `src/world/materials.js`): so end it at the ground.
- `hall`: see below.
- `room` and `shell`: along the platform, across it, and up from the rails, as in `shared/station.js`. For `room` `p` is the
  platform, `F` its floor, `R` the ceiling.

**`room`** can also have, without any code:

- `column: { wide: 1.1, deep: 0.8, color: 0xa9aeb2, foot: 0x7d8387 }`: square columns in the middle of the platform. `wide` is
  along it, `deep` across it (the same as `wide` if it is missing), `foot` a strip at the floor. `column: false`: no columns.
  Where they stand, `build(t, { p, F, R, end, columns })` is told: a list of places along the platform.
- `edge: 0xe4e4df`: the ceiling over the platform doors in this colour and as flat as the rest, not dark slats.
- `high: 3.4`: how high its ceiling is over the floor, if it is lower than the usual 3.9 m. The camera stays 0.35 m below it.
- `screens: { frame: 0xa3abb0, header: 0x5a6268, strip: 0xd6006e, ads: true }`: the colours of the platform doors (frames, the
  beam over them, the line on it), and adverts on the glass between them: `true` for those of the game, or names from `boards`.

A station that wants to look like the real one in everything draws the whole room itself: `whole: true`. Then the usual code only
keeps what does not show: the floor people stand on, what holds them back at the edge, at the wall and at the ends, the tunnel, and the
doors that move with the train. Floor, ceiling, walls, the glass between the doors, columns, benches and signs come from `build`.

- `openings: [[], [ring]]`: for each level the openings in its floor, where escalators pass through, as lists of corners
  `[along, across]`. Nobody stands there. `pieces([outline, ...openings])` in [hall/outline.js](hall/outline.js) cuts a floor or a
  ceiling around them.
- `behind: true`: the wall behind the platforms does not run straight: it has a niche, or a stair leads through it. The station puts it up itself,
  with `t.wall` for what stops people.
- `build` finds the doors in `t.s.edges`: each has `platform`, `side` (-1: at `p.a`, 1: at `p.b`) and `doors`, their middles along the platform.
  It is called once for each platform.
- `*above(t) {}`: everything that leads up from the platforms, called once, after both of them: escalators, stairs, the hall and the ways up.
  The usual escalators are not there then. `t` is the same, with heights above the middle of the station. Building blocks for all of it: [hall/README.md](hall/README.md).

Such a station can also bring what the usual code gives to all others. All of it may be missing. The example is
[bukitbintang/room.js](bukitbintang/room.js):

- `leaf({ b, g, moves, stays, plain }) {}`: its platform doors, one opening with everything up to the middle between two doors. `b` gets what
  is solid, `g` the glass. `x` is along the platform from the middle of the opening, `y` up from the platform, `z` towards the tracks from the
  leaves. After `moves(-1)` or `moves(1)` comes the leaf that slides to that side, after `stays()` what does not move.
- `display: { w, h, next, says(rows, now), paint(g, w, h, says) }`: its displays. `rows` has a list for each direction with the next trains,
  `{ to, wait }`, as many as `next`; `wait` is in **seconds**, `now` the time of day. `says` turns that into words. Only when the words change `paint` is
  called. Put the screens into `t.led`, with the part of the picture they show.
- `tunnel: 0.03`: how much light is in the tunnel behind the glass. Without it 0.3.
- `surfaces: () => import('./bukitbintang/mirror.js')` and `pictures(part)`: surfaces of its own on strong devices, for example a floor that mirrors
  the room. The file gives `roomSurface(place)` and `paneSurface(place, moving)`, the second one for the glass of the doors that move. `place` has the
  station `st`, `up` (how much higher its lower rails are than its middle), `map` (the sheet of `rooms`) and what `pictures(part)` returns. It is loaded and its programs are made in the
  background when somebody comes near; until then, and always on weak devices, the usual surface is there. **Only what goes into `t.own`
  instead of `t.b` gets it**, and it shows only the front of a face: wind every face to the right side (`flat(b, corners, towards)` in
  [world/fronts.js](../world/fronts.js) does it). `t.own` is the same as `t.b` where there is no such surface. Three things make such a program slow, and one computer alone
  does not show all of them: Windows writes a function out anew at every place that calls it, so call a long one at one place; a loop that begins or ends at a number worked out
  in the program, or goes over a long list, costs time in every picture; and a weak graphics chip slows down as a whole when a program gets too long. Measure before and after.
- `parts: { at, of: (kind, above) => 0 }`: when `roomSurface(place)` gives a list of surfaces instead of one. Everything is cut at the height `at` over the lower rails, and
  `of` says for each triangle which surface it gets, by its `KIND` and by whether it lies above that. So several small programs can do what one big one did, and they are made
  side by side. If a graphics chip refuses one of them, that part keeps the usual surface.

**`shell`** has four parts. One that is missing stays as at all stations, `false` leaves it out. `yield* t.usual()` in one draws the usual
one, for a station that only adds something to it.

- `roof`: over the platforms, with its posts and lamps. `deck`: the floor of the ticket hall from below and from the side, and the
  edge over its windows; on the ground also the roof and the ceiling of the hall. `legs`: the columns. `ways`: the covered bridges
  and stairs to the street.
- `high`: how far the roof is above the platform, for the camera: metres, or `(u, v) => metres`. The signs find the roof by themselves.
- The platforms, the walls and doors of the hall and the stairs inside stay. The platform lies 1.05 above the rails, the
  ceiling of the hall 2.05 below them, its floor 5.4 (on the ground: 6.9 above, half-sunken: 5.45 above).
- `t` has more here: `L` (all sizes, see `stationLayout()` in `shared/station.js`), `exits` (each with its `shape`), `galleries`
  as `{ u0, u1, v, exits }` (from the end of the hall to the farthest bridge, and their middle across), `columns` as
  `[along, across]`, `posts` (where along the platforms the posts of the usual roof stand), `roofs` (each roof over the platforms
  as `{ from, to, posts }`), `color` of the line,
  `ground(along, across)`. `wall` takes the same places: columns need one, or people walk through them.
  `station` says which station it is, for a file that is for several: `code` (that of the file's line), `codes`, `name`, and
  its boards with the name: `station.signs.add(corners, station.part('name'))`.
- Two faces in one place flicker while one walks past them: put one 1 cm before the other. `tests/flicker.test.js` finds such places at all stations and
  says where (along, up, across).
- At the lines with a vault (Kajang, Putrajaya, Shah Alam, Monorail), `shell.vault: { outside, inside, steel, slats }` gives the
  usual roof other colours.
- A `shell` with posts of its own names their places along the platforms in `posts` (a list, or a function of `L`): seats,
  boards and adverts keep clear of them. This also counts where the roof is a vault.
- `shell.bare`: strips beside the station where no tree of the map grows, `[along, across, to along, to across, wide]`, for what a look of a
  line puts there. The file of a place says it with `bare` in the metres of the map, because it is loaded later than the trees are planted.
- Columns that only stand in the wrong place need no `legs`: `columns` in `SITES` moves them.

**The look of a line**: stations without a file here get it from [lines/](lines/README.md). The keys for the ticket hall and the platforms
above the ground stand there (`inside`, `platform`, `signs`). They work in the file of a station too.

**A longer ticket hall for a raised station.** The usual one is 42 m long (21 m to each side of the middle). Abdullah Hukum's is 95 m,
like the real one: `abdullahhukum.js` is the example. It takes two things:

1. In `SITES`, its length, by the code of the station: `halls: { KJ17: [-47.5, 47.5] }`, from where to where along the platforms, in
   metres from the middle. The two ends need not be alike. By the code, so that a file with a station below ground too (with `hall`, above)
   can have one for each. Everything that is usual grows with it: floor, walls, windows, ceiling, lamps, posters at the ends, the guide,
   the camera, the exits and the galleries (which begin at the new ends). Beyond the ends of the platforms the hall gets a flat roof.
2. In the file, what stands in it, as `inside` (see [lines/](lines/README.md)). In a long hall that is needed, or it is a long empty room:
   for example `more: together(shops, columns({ color: 0xb8282c }), guide())`, in this order, so that the columns keep clear of what
   stands there and the strips go around both. `t.stand(…)` for whatever people walk around.

Also look at: the map's columns of the viaducts and flyovers, which kept clear of the short hall only (`columns` in `SITES` takes one
away; the test in `tests/abdullahhukum.test.js` shows how to find them), an own `shell.deck` (it must go from `L.hall.u0` to `L.hall.u1`,
and its front may have to grow too), and the exits. A door in the side wall reaches to 1.7 m from the end; its ticket machines then stand
on the other side of it, if they would stick out. **Not made:** a door to a bridge in an end wall (`doors` are in the side walls only; an
exit beyond the end gets a gallery), a floor at another height than the usual one, and a second hall. `L.hall.u` is still there, the
farther of the two ends: pieces that are written for the usual hall (`lines/ampang.js`, `lines/monorail.js`, `transit/walks/`) take it, so
use `u0` and `u1` in new code, and look at those before a station that they draw gets a hall of its own.

**Exits of raised stations** in `SITES`: `{ name, u, side, out, dir }`. `u` is along the platform, `side` 1 or -1 across it. The
bridge goes `out` metres before the stairs begin; they lead along the platform (`dir` 1 or -1) or straight on (0).

- Up to 19 m from the middle the door is in the side wall of the hall. Where the stairs to a platform lead along this wall it
  moves to the closest free place: less than 1 m from the middle, or 16 m and more.
- Farther away a gallery leads there below the platforms, from a door in the end wall. The bridge from it moves to the closest
  gap between two columns. `v` puts the gallery somewhere else across the platform.
- A door that leads to a mall over a bridge, or a tunnel from the hall: put it into `shared/doors.js` too, then the planner, the lesson and
  the guide lead there, see [doors of malls](../../docs/handover/doors.md)
- Two exits on the same side need 3.5 m between their bridges, after the game has moved them, and the stairs of one must not
  lead to the bridge of the other: otherwise a railing stands in the way. `npm test` walks through such stations.
- At Masjid Jamek (AG7) a wall divides the hall: a gallery there needs `v`.
- The game knows nothing about houses, roads and columns of the tracks there: look at the picture.
- On the ground `u` has to stay inside the hall, up to 3 m from the middle.

**`hall`** is the ticket hall between the street and the platforms. With it people come up from the platform into the hall, see
which way each exit is, walk there and go up. Without it the escalator asks which exit they want. All places are
`[along the platform, across it]`, `dir` is `[1, 0]`, `[-1, 0]`, `[0, 1]` or `[0, -1]`:

- `y`: the floor above the rails of the lowest platform, more than 7 m above the upper one. `high`: up to the ceiling.
- `rooms`: rectangles `[from, to, from, to]`. Where they touch there is no wall. A fifth item `{ floor, wall, ceiling }` gives
  that room colours of its own. With `ceilingKind` (in `look` or in a room) the ceiling is made of flat panels (`KIND.panel`)
  and not of slats. `panels: [2.4, 0.7]`: so wide and so high are the panels of the walls. `across: true`: the lamps lie across the hall, and the
  tiles of the floor mirror them that way.
- `wells`: escalators down to a platform (`level`). `exits`: escalators up, `name` as in `shared/stations.js`. `at` is the
  middle of the first step, `dir` the way they lead (6.7 m; down to a platform it is less where its ceiling is closer than that),
  `way` the corners in front of them for the guide.
- `corners`: places from which one sees into the arms of the hall.
- `gates`: rows of ticket gates across the hall, `{ u, v0, v1 }`, or along it, `{ v, u0, u1 }`. With `shut` so many metres at both ends are closed, `gateColor` paints
  them. A row whose lanes are not all alike says where its machines and lanes are: `posts` and `lanes`, as `lanesOf()` in `hall/fittings.js` gives them. `shops`: where one stands to buy a ticket, `{ at, way }`, right before a machine that `more` draws, one place on each side of the gates that
  has machines. The guide leads there first, `way` as for the wells. A hall that is part of a way on foot (Bukit Bintang) says the same in the plan
  of that way: `lesson: { y, gates, shops }`, and a goal `shop`. `boards`: signs, read by who walks along `dir`; `rear` is for the others, with `low` they hang on a wall. `marks`: letters and an
  arrow on the floor.

More of them for a hall from which people walk on to another station. Put its numbers into a file `plan.js` of their own, without
looks: the way on foot reads them too. Examples: `pasarseni/plan.js`, `merdeka/plan.js`, `muziumnegara/plan.js`.

- `y`: `UPPER` from `shared/station.js`, the height where the two escalators of the usual platform end.
- `names`: what each room is called, in the order of `rooms`. The one over the platform is `hall`.
- `wells` with `open: true, long, half`: these escalators come up through the floor by themselves. Only the opening and its railing are
  built. `exits` need no `way` there.
- `links`: like `exits`, but to the other station, one for each way on foot that begins here ([more than one](../../docs/handover/walks.md#a-second-way-from-the-same-station)): `{ name, at, dir, long: 1, half, open: true }`. The wall is left out there, and the way
  begins behind it.
- `posts`: columns people have to walk around, `[along, across, half as wide, half as deep]`. They are for the guide; `more` draws them.
- `fences`: lines like those of the gates, where one cannot walk from one room to the next: a pane of glass, for example. **Gates and fences stand where two rooms touch**, and together they close
  that place from wall to wall. Then the plan says by itself which rooms lie behind the gates (`areas()` in [hall/lines.js](hall/lines.js)), and a hall can have parts beside each other for people with
  and without a ticket. Example: `maluri/plan.js`.
- `own: ['lamps', 'gates', 'fences']`: these the station draws itself, in `more`. An exit without `board` gets no board before its stairs: the station hangs its own signs there.

**`walk`** is how the way on foot from this station to another one looks. Where it leads, its signs and its sentences are in
`src/transit/walks/`, one file for each place; how to make one: [docs/handover/walks.md](../../docs/handover/walks.md). Without `walk` it is
plain: white walls, and windows above the ground. Only one of the two stations may have it. `legs` has a list of keys for each piece
of the way, by its `id`:

- `wall`, `outside`, `roof`: colours, on level pieces also `floor` and `ceiling`, and `band`, a strip along walls without windows.
  `posters: true`: adverts of the game.
- `windows: [from, to]`: metres above the floor, or above the steps. Only above the ground. `null`: none. `only`: windows on one side
  of a level piece, `1` to the right of who walks along it, `-1` to the left.
- `posts: [u, …]`: where along it columns carry it. `[]`: none.
- `*inside(t, leg, { from, to })`: what else stands in it. x runs along the piece, z to the right of its middle, y is the height above
  the sea; `leg.y` is its floor, `leg.long`, `leg.half` and `leg.high` are its size. Stairs that come out of the ground are drawn in two
  parts, `from` and `to` are the heights of the one that is wanted: draw each thing in one of them only.
- `*shell(t, leg, ground)`: its outside. `yield* t.usual()` draws the usual one. `outline: false`: it brings its own walls for people in the
  street (`t.wall`).
  **Only what looks away from the sun throws a shadow.** So a roof needs a surface that looks down, too, 0.32 m or more over the ceiling, and a house without windows walls that look inwards. Nobody sees
  them. Without them the sun shines through (`tests/roofs.test.js`). Example: `maluri/link.js`.
- `*room(t, leg)`: draws the whole inside of a level piece in place of the usual floor, walls and ceiling. It also brings the walls for people (`t.wall`) and what closes the
  piece where the next one is narrower. Examples: the covered way and the hall of glass at Maluri (`maluri/bridge.js`, `maluri/glasshall.js`).

All pieces of `parts.js` work there. Whatever stands in the way needs a `t.wall`, and nothing may stand where the guide leads: the tests
find that.

**`parts.js`** has pieces for all stations: `crystal` (glass entrance), `pylon`, `signpost`, `tactile` (yellow paving),
`busStop`, `motorbikes`, `stall`, `shopSign` (the name of a shop), `covered` (roof over a bridge), `coveredLinks` and `linkPiers` (a covered bridge of straight pieces on the `links` of a station, with its end wall, board and piers, as at Abdullah Hukum and Bandar Utama), `clad` (a new front for a building), `nameOn` (a name on a
wall), `gates` and `sides` (a row of ticket gates and its closed ends), `travelator` (one walks over it), and `standing`, which turns a piece.

`tests/hall.test.js` walks through the hall with the guide. **Afterwards** `tests/stations.test.js` checks every file: not too heavy, less on weak devices, boards without overlaps. Add
tests for exits, bridges and things in the street, as for Bukit Bintang. Then look at it by day and night, on the level
"lowest" too, and walk every way.
