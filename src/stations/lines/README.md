# The look of a line

One file here gives all stations of a line their look: the ticket hall, the platforms, the roof, the way down from the street. A
station with a file of its own (in the folder above) keeps that. The game finds the files by itself. Copy
[tests/line.js](../../../tests/line.js), it is a whole example. `parts.js` is kept free for pieces that several lines share: it is no look.

```js
export default {
  lines: ['KJ'],              // for which lines. Two lines with the same stations: ['AG', 'SP']
  codes: ['KJ30', 'KJ31'],    // or only for these stations, for example the newer ones. This goes before a file for the whole line
  boards: { tickets: { text: 'Tickets', back: '#1d4f9e', w: 512, h: 64 } }, // see ../boards.js
  signs: { back: '#17305e', ink: '#fff', soft: '#c3d0e6' }, // boards of the station: their colour, the words, the small words
  seat: 0x2f6fb5, escalator: 0xbfc6ca,                      // the usual benches, the sides of the escalators
  // Above the ground:
  inside: { floor, ceiling, walls, stairs, ends, gates, more }, // the ticket hall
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
| `gates` | Behind each door, z = 0 | `lanes`: the middle of both lanes, 1.2 wide each. The machines stand beside them from z = `from` to `to`, railings lead there at half of `wide` to each side |
| `ends` | Each free place at the end walls, z = 0: ticket machines, a counter, maps, adverts | `n`: 0 is the widest place; `wide`; `deep`: so far it may reach into the hall |
| `floor`, `ceiling`, `more` | The whole hall: x along it from `x0` to `x1`, z across it from `z0` to `z1` | `high`; `holes`: openings for stairs as `[x, x, z, z]`; `clear(z0, z1)`: from where to where along x there is none; `split`: a wall stands at z = 0 (Masjid Jamek) |

| `platform` | What it is, and where | Facts |
| --- | --- | --- |
| `floor`, `edge`, `line` | The floor, the stone at the edge, the yellow line: only a colour, or `false` | |
| `back` | The low wall along the platform. It fills z from 0 (the street) to 0.1 | `wide` |
| `stands` | A place about every 9 m, between the posts of the roof and away from the stairs: seats, boards, bins | `n`; `wide`; `deep`; `island`: in the middle between two tracks, so z goes to both sides. If not, z = 0 is the wall |
| `more` | The whole platform: x from `-end` to `end`, z from `p.a(x)` to `p.b(x)` | `p`; `end`; `level` |

The ceiling of a station on the ground belongs to its `deck`: there `ceiling` draws only the lamps, and a colour changes nothing. An own `shell.roof` learns from `t.posts` where the
usual posts stand. Put its posts there, then `stands` keeps clear of them.

**`t`** has `b`, `g`, `plain`, `signs`, `part(name)` and `wall()` as in the file of a station, `color` (of the line), `L` (all sizes), and:

- `stand(x0, x1, z0, z1, high)`: something stands here. People bump into it, and in the hall the arrow leads around it. Everything that
  people could walk into needs it, also glass and boards. Leave 1.3 m between two things, so that people can pass. The usual ticket
  machines at the end walls are 0.8 m deep.
- `sign(what, x, y, z, wide, high)`: a board, with its lower middle at x, y, z. `what` is a name from `boards`, one of the station (`name`,
  `front`, `dir0`, `dir1`, `exit0` to `exit3`), or a number for an advert of the game.
- Shapes from Blender: `model(t, SHAPE, { x, z, turn: Math.PI / 2 })`. The front looks at the people then.

Light: `{ night: 0.8 }` in the hall, `{ night: 0.6 }` on a platform: so much the lamps there give after dark. By day everything inside and the floor of the
platforms is marked as under a roof (`b.roofed`): the light of the sky is not blue there, so write the colour you want to see.

**`entrances`**: `stone` alone gives the usual ones walls in another colour, without it an own one has the usual walls. One exit can have
its own: `A: { w, build(t) {} }`. Those of a line do not know the names of its stations. `t.station` has the boards of the station: with `{ ...t, ...t.station }` in place of `t`
the pieces in `../parts.js` take `front` (its name) and `exit` (the letter of this exit). `t.exit` is the name of the exit.

**A station with a file of its own** can use the same keys, also from a line: `import KJ from './lines/kelanajaya.js'`, then
`inside: KJ.inside`. It has to bring the boards for it: `boards: { ...KJ.boards }`.

**Checking**: `npm test` tries every file at one station of each kind of its line, and at Masjid Jamek. People have to get in and out by every
exit, nothing may stand there that they walk through, and it may have 5,000 triangles more than the usual station (1,500 on weak devices). Then look at it: hall,
platform and street, by day and by night, also on the level "lowest".
