# The look of a line

One file here gives all stations of a line their look: the ticket hall, the platforms, the roof, the way down from the street. A
station with a file of its own (in the folder above) keeps that. The game finds the files by itself. Copy
[tests/line.js](../../../tests/line.js), it is a whole example. `parts.js` has the pieces that several lines share (gates, ticket machines,
counters, maps, benches, see the end of this file): it is no look.

```js
export default {
  lines: ['KJ'],              // for which lines. Two lines with the same stations: ['AG', 'SP']
  codes: ['KJ30', 'KJ31'],    // or only for these stations, for example the newer ones. This goes before a file for the whole line
  boards: { tickets: { text: 'Tickets', back: '#1d4f9e', w: 512, h: 64 } }, // see ../boards.js
  signs: { back: '#17305e', ink: '#fff', soft: '#c3d0e6' }, // boards of the station: their colour, the words, the small words
  // in signs: exit: { back: '#1f7a3d', ink: '#fff' } for the exit boards (usually yellow), below: { back, ink, soft, exit } for stations below the ground
  seat: 0x2f6fb5, escalator: 0xbfc6ca,                      // the usual benches, the sides of the escalators
  colors: { KJ31: { wall: 0x5d9d50, seat: 0x2f6fb5 } },      // one station that differs, by its code: walls, floor, ceiling below, benches
  // Above the ground:
  inside: { floor, ceiling, walls, stairs, ends, gates, tickets, more }, // the ticket hall
  platform: { floor, edge, line, back, stands, more },      // the platforms
  shell: {},                  // the roof and the building, see ../README.md
  // Below the ground:
  room: {},                   // the platforms, see ../README.md
  entrances: { stone: 0x8d9499, all: { w: 2.2, build(t) {} } }, // the way down, the same for every exit
};
```

**Each part** of `inside` and `platform` can be

- missing: it stays as at all stations,
- a colour: the usual thing in this colour (not for `more` and `stands`),
- `*name(t, facts) {}`: the file draws it. To add something to the usual one: `yield* t.usual()`, or `t.usual(0x818283)` in another colour
  (not for `ends`, `stands` and `more`),
- `false`: nothing is there. Without its `floor` people see through the platform: draw another one in `more`.

People walk and bump into walls, doors and gates where they always do, whatever is drawn. So a wall has to fill its place, a door stays
open, and the lanes of the gates stay free. The openings for the stairs and the signs that show the way come from the game, too.

**Positions**: x to the right for whoever looks at it, y up from the floor, z towards them.

| `inside` | What it is, and where | Facts |
| --- | --- | --- |
| `walls` | One piece of wall, or one door, at a time. It fills z from 0 (the street) to 0.12 (the hall). People see both sides | `wide`; `high`; `door`: how high its opening is, or 0; `end`: at an end of the hall, where the usual wall has no windows |
| `stairs` | The big walls around the stairs in the middle of the hall. Only a colour: take that of your walls | |
| `gates` | Behind each door, z = 0 | `lanes`: the middle of both lanes, 1.2 wide each. The gates stand beside them from z = `from` to `to`, railings lead there at half of `wide` to each side |
| `tickets` | The ticket machines of each door. They stand **before** the gates, as in reality, beside the lane that the arrow takes, and people buy in front of them. x along the machines, z = 0 is their back, seen from the hall. With `false` the arrow leads straight to the gates | `wide` (1.28); `deep` (0.57). People walk around the whole place, whatever is drawn. Draw nothing higher than 1.8 m there: when people turn to the stairs, the camera looks over it. Only a board that hangs freely (`hang`, see below) may be higher |
| `ends` | Each free place at the end walls, z = 0: a counter, maps, adverts. No ticket machines: these walls are behind the gates | `n`: 0 is the widest place; `wide`; `deep`: so far it may reach into the hall |
| `deep` | A number: how far the places of `ends` may reach into the hall. 2.4 above the ground, 1.2 in a hall on the ground; with 2.4 such a hall can get the deeper counters too | |
| `ceilingLight` | A number: a light on the usual ceiling, 0 to 1, for a dark colour | |
| `floor`, `ceiling`, `more` | The whole hall: x along it from `x0` to `x1`, z across it from `z0` to `z1` | `high`; `holes`: openings for stairs as `[x, x, z, z]`; `clear(z0, z1)`: from where to where along x there is none; `split`: a wall stands at z = 0 (Masjid Jamek) |

| `platform` | What it is, and where | Facts |
| --- | --- | --- |
| `floor`, `edge`, `line` | The floor, the stone at the edge, the yellow line: only a colour, or `false` | |
| `doors` | The low screens with doors at raised MRT platforms: only colours | `{ frame, rail, leaf }`: posts and the bar below, the bar on top, the sliding doors. Below ground: `room.screens` has the same |
| `back` | The low wall along the platform. It fills z from 0 (the street) to 0.1 | `wide` |
| `stands` | A place about every 9 m, between the posts of the roof and away from the stairs: seats, boards, bins | `n`; `wide`; `deep`; `island`: in the middle between two tracks, so z goes to both sides. If not, z = 0 is the wall |
| `more` | The whole platform: x from `-end` to `end`, z from `p.a(x)` to `p.b(x)` | `p`; `end`; `level` |

The ceiling of a station on the ground belongs to its `deck`: there `ceiling` draws only the lamps, and a colour changes nothing. An own `shell.roof` learns from `t.posts` where the
usual posts stand. Put its posts there, then `stands` keeps clear of them, and tell each to `t.post(x, z, half)` (half: half as thick as it is):
then people walk around it, and the camera still looks past it. A `wall()` there would make the camera jump.

**`t`** has `b`, `g`, `plain`, `signs`, `part(name)` and `wall()` as in the file of a station, `color` (of the line), `L` (all sizes), and:

- `stand(x0, x1, z0, z1, high)`: something stands here. People bump into it, and in the hall the arrow leads around it. Everything that
  people could walk into needs it, also glass and boards. Leave 1.3 m between two things, so that people can pass. What stands in the
  place of `tickets` needs none.
- `sign(what, x, y, z, wide, high)`: a board, with its lower middle at x, y, z. `what` is a name from `boards`, one of the station (`name`,
  `front`, `dir0`, `dir1`, `exit0` to `exit3`), or a number for an advert of the game.
- `hang(what, x, y, z, wide, high)`: the same board, but it hangs from the ceiling. It fades out while it is between the camera and the player.
- Shapes from Blender: `model(t, SHAPE, { x, z, turn: Math.PI / 2 })`. The front looks at the people then.

Light: `{ night: 0.8 }` in the hall, `{ night: 0.6 }` on a platform: so much the lamps there give after dark. By day everything inside and the floor of the
platforms is marked as under a roof (`b.roofed`): the light of the sky is not blue there, so write the colour you want to see.

**`entrances`**: `stone` alone gives the usual ones walls in another colour, without it an own one has the usual walls. One exit can have
its own: `A: { w, build(t) {} }`. Those of a line do not know the names of its stations. `t.station` has the boards of the station: with `{ ...t, ...t.station }` in place of `t`
the pieces in `../parts.js` take `front` (its name) and `exit` (the letter of this exit). `t.exit` is the name of the exit.

**A station with a file of its own** can use the same keys, also from a line: `import KJ from './lines/kelanajaya.js'`, then
`inside: KJ.inside`. It has to bring the boards for it: `boards: { ...KJ.boards }`.

**New file?** The dev server finds a file that you add here only after a restart, or after `touch src/stations/index.js` (Vite keeps the list of files).

**Checking**: `npm test` tries every file at one station of each kind of its line, and at Masjid Jamek. People have to get in and out by every
exit, nothing may stand there that they walk through, and it may have 5,000 triangles more than the usual station (1,500 on weak devices). Then look at it: hall,
platform and street, by day and by night, also on the level "lowest".

## Pieces that lines share: `parts.js`

Code that two files of one line share goes into a folder here, like `mrt/`: the game does not read what is in it as a look.

Seven lines must not get the same gate in seven colours. So every piece has a few **kinds**, with shapes from real stations, and you give
it colours and a few sizes. A look is then short:

```js
import { ends, gates, stands, tickets } from './parts.js';

export default {
  lines: ['KJ'],
  boards: { office: { text: 'Customer Service', back: '#17305e', w: 512, h: 96 }, tickets: { text: 'Tickets', back: '#1d4f9e', w: 512, h: 64 } },
  inside: {
    gates: gates('flap', { body: 0xc4cacd, top: 0x1b1e22, wing: 0xb3203a }),
    tickets: tickets({ kind: 'cabinet', reload: true, sign: 'tickets' }),
    ends: ends({ counter: { kind: 'booth', sign: 'office' }, map: { kind: 'stand' }, adverts: true }),
  },
  platform: { stands: stands({ bench: { kind: 'shell', seat: 0x2f6fb5 }, bin: true }) },
};
```

| Piece | Kinds | Colours and sizes (all are optional) |
| --- | --- | --- |
| `gates(kind, look)`: a whole `inside.gates` | `flap`: slim steel posts, a flap in a colour on each side of the lane. `glass`: taller posts, clear flaps, a lit top. `tripod`: cabinets with a turnstile. `cabinet`: steel cabinets with a sloping top and a red three-cornered flap on each side of a lane (`wing` is its colour, `top` that of the reader), as at the Shah Alam Line | `sign` (a board of the file that hangs over the row and looks at the hall), `signSize` (`[2, 0.25]`), `signY` (its lower edge, 2.94: higher than the exit board behind it), `body top wing plate pass stop glass rail`, `fence`: `'glass'`, `'bars'` or `'none'` (the sides), `stripes`: `[dark, light]` (a zebra crossing on the floor), `high` |
| `tickets(look)`: a whole `inside.tickets` | Two machines before the gates, their front to the lane. A panel at their backs, because people see it from the hall, with a band of colour at its top. The boards hang freely above. The kind of machine is `cabinet` or `kiosk`, see `machine` below | `kind`; the colours of the machine; `reload`: the second one is for the card (`true`, or its colours); `sign`: a board of the file, 512 by 64; `steps`: another one over it, how to buy a token, 320 by 144; `back` (the panel), `band` (the colour of the line if you say nothing) |
| `ends(look)`: a whole `inside.ends` | The widest place gets the counter, a map, adverts. The others get adverts, and every second one a map. The counter is of the kind you ask for if the place is deep enough (`room(kind)` says how much a kind needs, 2.4 m above the ground), else of the next flatter kind by itself: a hall on the ground (1.2 m) gets a `window`. Adverts: a few large ones, four in a place at the most, 1.2 m or more between them, and each place begins with another one | `{ counter, map, adverts }`: the first two are `{ kind, sign, ...}` as below; leave one out and it is not made. `machines` and `steps` throw: they belong into `tickets` |
| `machine(t, kind, x, z, look)`, `machines(t, kind, x0, n, look)`: ticket machines, one or a row, for example in a hall below ground. A row stops people | `cabinet`: tall steel, screen in a frame. `kiosk`: slimmer, lit head that leans back. `reload`: a card machine, green | `body trim dark screen header led`, `w d h` |
| `counter(t, kind, x0, x1, look)`: an office against a wall | `booth`: glass on all sides, a band over it, a roof (2.2 m deep). `desk`: closed cabin with a window and a hood (1.85 m). `window`: flat, a window in a panel of the wall with a shelf, a band and a lamp (0.85 m, for halls on the ground) | `base fascia` (the colour of the line if you say nothing) `stripe frame top glass roof lamp`, `d`, `sign`: a board for the band |
| `lineMap(t, kind, x, z, look)`: a lit map with a band on top | `stand`: on a dark foot, in the hall. `wall`: a frame on a wall. `strip`: long and low | `frame band` (the colour of the line) `face plinth ink`, `board`: a board of the file for its face, else the line is drawn: a thick line that winds in rows, a white dot with a dark ring for each stop, the station of the hall in a golden halo, stations where one can change (also on foot to another station of the hub) with a dark centre. `line`: id like `'KJ'`, `w` and `h` (to make it larger), `y`. `mapFace(kind, look)` says how large the face is in metres, so that a board for it can have the same shape: it fills the whole face |
| `roof(kind, look)`: a whole `shell.roof`, with its posts where the usual ones stand | `shed`: a corrugated roof that rises towards the track, on posts with a rafter, a strut and a rod each; between two tracks a V, with the post in the middle (two beside the stairs). `truss`: an arch over each platform on steel trusses (arch, tie and struts at every post) with a strip of glass along the top; `glass` is 0.3, 0 closes it, `rod`, `tree`, `arch` and `bars` do nothing; weak devices get the arch alone at every second post and no glass | `post truss rod sheet under edge lamp` (colours; `edge` is the colour of the line), `round: true` for round posts, `tree: true` for posts that fork at the top into thin branches (two across and two along the platform; weak devices get two), `glass` (0 to 1: a pale sheet that lets the light through, this opaque, with `bars` under it and `lit` for how bright the underside is; weak devices get the opaque sheet), `arch: true` (a curved canopy: the roof is an arc with seven points, five on weak devices, springing at the wall and with its crown over the track, or over the middle of an island) |
| `stands(look)`: a whole `platform.stands`; `bench(t, kind, x, z, wide, look, facing)`, `bin(t, x, z, look)` | `plank`: a steel plank with a back. `shell`: a seat for everybody. Between two tracks the board has an advert on both sides | `{ bench: { kind, seat, frame, back }, board: { frame, pole }, bin }` |
| `diamonds(look)`: a whole `platform.more` | Diamonds in the floor of the platform, in rows along it (two between two tracks, one beside one), away from the stairs and from the edge to the track | `color`, `inner` (a smaller diamond of another colour inside each), `every` (2.4 m), `long` and `wide` (the size), `edge` (0.85), `rows` |
| `inlays(look)`: a whole `inside.floor` | The floor with small squares or diamonds of another colour in a grid, 1 cm and a bit above it | `color`, `inlay`, `shape` (`'diamond'` or `'square'`), `every` (2.4), `size` (0.54). Weak devices get them twice as far apart |
| `lamps(look)`: a whole `inside.ceiling`; `free(room)` | A dark ceiling with round lamps in a grid, none over an opening of the stairs. `free(room)` gives the parts of a ceiling that are not over an opening, as `[x0, x1, z0, z1]` | `color`, `lamp` (the glow), `r` (0.14), `every` (`[along, across]`, `[3, 3]`), `ring`, `light` (a light on the ceiling itself, 0 to 1). Weak devices get fewer, square lamps |
| `columns(look)`: a whole `inside.more` (or part of one, see `together`) | `round`, `square` and `tulip` (round, and opens towards the ceiling). In rows along the hall, only where nothing is in the way: 1.3 m from doors, gates, machines, counters, stairs, walls and each other. Each one stops people | `color foot band` (a ring round the shaft: a colour, or `true` for the line), `wide` (0.5), `every` (metres between two, 9), `rows` (where across the hall, 0 to 1, `[0.5]`), `plate` (a board: `'name'` is the name of the station), `flare` (how much wider a tulip is at the top, 2.4), `top` (a second colour for the upper part, from `topAt` of the height, 0.6), `rowsAt` (instead of `rows`: metres across the hall from its middle, like `[-3, 3]`), `sign` (a board of the file on the two faces that look along the hall, like `'exit'`), `signSize` (`[0.46, 0.26]`), `signY` (its lower edge, 2.05). `columnSpots(s, room, look)` says where they stand |
| `guide(look)`: a whole `inside.more` (or part of one, see `together`) | The path for blind people on the floor from every gate to the foot of every stair: straight, with right angles, never through a wall, a gate, a machine, a column or anything else that stops people. Put it after the columns | `color rib dot` (yellow at most lines; dark grey with dots at the Shah Alam Line), `width` (0.4), `pattern` (`ribs`, `dots` or `plain`), `warning` (dots where it turns and ends, `true`), `slant` (`true`: it cuts corners and runs at a slant where nothing is in the way, as on the photos of the Kajang Line; `false`). Weak devices get the flat strip. `guidePaths(s, room, look)` gives the ways |
| `together(...pieces)` | Joins pieces of one part into one: `inside.more` is one function, so `more: together(columns(...), guide(...))` | |
| `beams(look)`: a whole `inside.ceiling` | The underside of what is above: white beams along and across, corrugated sheet between them, strip lights in the bays. The openings of the stairs stay free | `sheet beam lamp` (colours), `bay` (3.2), `every` (3.6, across), `deep` (0.4) |
| `fan(t, x, z, look)`: one big ceiling fan, for your own `*more` | A black hub on a stem, 3 or 4 long blades. Put it where `clear(z - 1.4, z + 1.4)` has room | `high` (of the ceiling), `color span blades drop turn` |

- The pieces call `t.stand()` for what people could bump into and draw less when `t.plain` is set. Draw your own things next to them the usual way.
- Each piece is a plain function of the tools `t`: from your own `*gates(t, facts)` you can call `yield* gates('glass', look)(t, facts)`, or `machines(t, 'kiosk', x, 3, look)`
  from your own `*ends`. A kind that does not exist throws at once.
- A line that wants another shape (a door, a column wrapper) draws that itself. If a piece misses a knob that more lines need, write it in your notes under
  "Needed from the shared code" and tell the one who owns `parts.js` (B6, for now).
- Rules of the game for what stands in a hall (see above): leave 1.3 m between two things that people could walk between. The things of
  `ends` stand in a row at a wall, 0.3 to 0.6 m apart: nobody can enter these gaps and the arrow does not lead there. The row is filled from
  one side, and what is deeper than its place is not built. Everything that people could walk into is stopped, also glass, maps and boards.
  The ticket machines are 0.46 to 0.55 m deep, as the real ones.
- Two faces never lie in one plane, or they flicker when somebody walks: what lies on something else stands out by at least 5 mm (better 1 cm), and what is covered has no face there (`'zZ'`, not `'yzZ'`, under a frame).
- Gates, counters, machines and the roof were drawn after photos of Kelana Jaya Line stations (old and new). The other kinds are made for the lines that come next: look at a photo of your station and
  pick the kind that is closest, then say in your notes why.
- `tests/linesparts.test.js` tries every kind alone and in a station.
