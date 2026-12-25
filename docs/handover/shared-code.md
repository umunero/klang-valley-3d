# Shared code the places wait for (step 3 of part C)

Branch `shared-code`, cut from the walk at Masjid Jamek (pull request 8). State of 25 December 2026. **Not finished: no pull
request yet**, see "Open". How to write the new keys: [src/stations/README.md](../../src/stations/README.md).

## What is there

| For | What | Where |
| --- | --- | --- |
| B2 KLCC | own escalator color, columns and screens on a platform below ground | `escalator`, `room.column`, `room.screens` |
| B4 Pasar Seni | exits of raised stations farther from the hall, with gates, gallery and guide | `exits` in `shared/stations.js` |
| B1 Bukit Bintang | own roof, deck, columns and ways to the street | `shell: { high, roof, deck, legs, ways }` |
| B1 Bukit Bintang | roads and columns of the map moved, one-way roads, columns of the station moved or removed | `oneway`, `roads`, `columns` in `shared/stations.js` |

Faults mended on the way. All of them are in `main` too:

- **The guide in raised and ground stations.** Of 1,808 walks, 905 had an arrow that jumped back and forth, and in 689 one got
  nowhere. Now none jumps and 5 get stuck, all at openings that only the test city leaves empty.
- The guide in the street: where no way leads to an entrance, the arrow swung for ever between the end of the way and the entrance.
- People walked right through the columns below raised stations. They are solid now.
- A door between about 2 and 15 m from the middle opened behind the stairs, at stations with a platform on each side. It moves
  to the closer end of the stairs now (0.9 or 16.05 m).

## For the places

**B2 KLCC**, tried in the game: top level `escalator: 0x1c9aa0`; in `room` `column: { wide: 1.1, color: 0xa9aeb2, foot: 0x7d8387 },
screens: { frame: 0xa3abb0, header: 0x5a6268, ads: true }`. Take the own square columns out of `room.build`, keep the sign between them.

**B4 Pasar Seni**: in pull request 7 alone, Plaza Rakyat cannot be left on foot and exit D of Pasar Seni does not work. With this
branch both work, walked with the guide by day and night. Exit D is really about 59 m north of the middle, but a house of the map
(u 42 to 78.9) is in the way: take it away in `shared/stations.js` first. Exit A of AG8 moves from u -48 to -46.38, because a
column stands there. The game does not know houses or columns of the tracks: look at the picture after moving an exit.

**B1 Bukit Bintang**: copy the constant `BUKITBINTANG` of `tests/moved.test.js` into the entry `bukitbintang` of `SITES`, and add to
its `columns` those of the station: `[[2.9, 1328.5], [-3.7, 1332.6]], [[-0.7, 1317], [-8.8, 1315.9]], [[-7.9, 1294.1], [-15, 1295.8]],
[[-4.3, 1305.6]], [[-11.5, 1282.7]]`. Exits: C `u: 15.4`, A `u: 16`. A rough roof and deck to start from:
[bukitbintang-shell.js](bukitbintang-shell.js), it belongs into `src/stations/bukitbintang/shell.js`, with `shell,` in the station file.
Unsure in the road list: the corner moved by 7.9 m is inferred, not measured; three points north of the crossing are a guess; the
map has both carriageways there running north. Check these in Street View.
Not possible yet: a higher hall floor, the two real halls beside the beams.

## For A: joining

`shared-code` joins with `main` and with each of the four place branches without a clash; with `job-4` it clashes in
`src/transit/signs.js` and `stations.js`. The places clash with each other:

- `shared/stations.js`: keep all blocks, and put `  },` and `  {` back before the comment "KL Sentral: the Kelana Jaya Line" and
  before `id: 'pasarseni'`.
- `src/stations/hall.js`, start of `build()`: first `const ups = [...exits, ...(plan.links ?? [])].map(rect), downs = wells.map(rect);`,
  then the block `if (t.s && t.st) {` of KLCC. Delete the old line `const ups = exits.map(rect), downs = wells.map(rect);`.
- `tests/klsentral.test.js`: delete `assert.equal(siteOf(stationOf('KG16')), null);`.

## Checked

- `npm test`: 362 pass, 0 fail. `npm run build` works.
- In the game, all places joined: platform of KLCC; Pasar Seni out by D, Plaza Rakyat in by A; Bukit Bintang with own roof, deck,
  moved columns and road, by day and night, from the street and on the platform; there out by exit C.

## Open

- **Exit A of Bukit Bintang: two of four walks stood still on the lowest steps.** Less than 1.4 m above the street the guide
  goes over to the way in the street, and that way began through the side wall of the stairs. It has to lead to the foot first.
  Look at `low()`, `aim()` and `seek()` in `src/transit/guide.js`, and at `inStreet()` in `src/world/solids.js`.
- Not checked: the way in at Bukit Bintang (my test began inside the Lot 10 building); the level "lowest"; tests and build of the
  joined places; an ordinary raised station and the inside of a train after these changes; walking over the moved roads; a real
  phone, Safari, Firefox; `npm run check:devices`.
- The last picture of the way in at Plaza Rakyat was black, on the platform. Not looked into.
- Ideas: a test that far exits stand clear of columns and houses; a test over all files with a `shell`; walls for the roof posts
  on raised platforms.
