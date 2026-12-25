# Shared code the places wait for (step 3 of part C)

Branch `shared-code`, cut from the walk at Masjid Jamek (pull request 8), so it goes into `main` after it. State of 25 December
2026: finished. How to write the new keys: [src/stations/README.md](../../src/stations/README.md), and for the look of a line
[src/stations/lines/README.md](../../src/stations/lines/README.md).

## What is there

| For | What | Where |
| --- | --- | --- |
| B2 KLCC | own escalator color, columns, screens and ceiling over the doors on a platform below ground; its `build` is told where the columns stand | `escalator`, `room.column`, `room.screens`, `room.edge`, `columns` |
| B4 Pasar Seni | exits of raised stations farther from the hall, with gates, gallery and guide | `exits` in `shared/stations.js` |
| B1 Bukit Bintang | own roof, deck, columns and ways to the street | `shell: { high, roof, deck, legs, ways }` |
| B1 Bukit Bintang | roads and columns of the map moved, one-way roads, columns of the station moved or removed | `oneway`, `roads`, `columns` in `shared/stations.js` |
| B6, then B1 to B4 (job 9c) | a look for each line: ticket hall, platforms, boards, roof, the way down from the street | one file in `src/stations/lines/`; the keys `inside`, `platform` and `signs` work in the file of a station too |
| B1 Imbi, Hang Tuah | a part that keeps the usual one and adds to it | `yield* t.usual()` in `shell`, `inside` and `platform` |

Faults mended on the way. All but the last three are in `main` too:

- **The guide in raised and ground stations.** Of 1,808 walks, 905 had an arrow that jumped back and forth, and in 689 one got
  nowhere. Now none jumps and 5 get stuck, all at openings that only the test city leaves empty.
- The guide in the street: where no way leads to an entrance, the arrow swung for ever between the end of the way and the entrance.
  At a sharp corner it jumped back to the corner once more.
- **The guide on the stairs to the street**, at every station above the ground. It let go 1 m before their foot, and the way from
  there began through the side wall: two of four walks out of exit A at Bukit Bintang stood still. From a bridge it pointed through
  the railing. Beside the stairs in the street it showed their top, behind the wall. Now it leads to the foot first, around the end
  of the wall, and looks for the way on while people still walk down.
- **The guide in a ticket hall** (`src/transit/turns.js`, new). Whoever came in by another door than planned was led straight through
  the railing of the gates or through stairs. The hall has a small way finder of its own now. The gates are built from the same
  measures: whoever changes them changes both.
- People walked right through the columns below raised stations. They are solid now.
- A door between about 2 and 15 m from the middle opened behind the stairs, at stations with a platform on each side. It moves
  to the closer end of the stairs now (0.9 or 16.05 m).
- Behind such a door the arrow led people back into the gates, because it let them turn to the stairs before the end of the railing: in by
  B and D at Imbi they stood still (mended at 11:55).
- A bench could stand 2 m before the stairs of a platform in the middle, right where the arrow points (Pasar Seni).
- Two exits that share a gallery: the arrow took the first one, not the one of the route.
- Where the stairs of a far exit lead back towards the middle, people fell through its bridge. The same for walls that a `shell`
  draws far from the middle of its station: nobody bumped into them.
- The beams between the columns hung 25 cm through the ceiling of a gallery.
- **What a file puts into a ticket hall** (new in this branch, mended at 11:40): the arrow led people from the gates to the stairs, and
  from one platform to the other, straight into it. On the ground that happened with everything 1.2 m deep at the end walls. Now
  the usual way is taken only where nothing stands on it. At the foot of the stairs nobody is led back into their railing any more.

## For the places

**All**: two exits on one side need 3.5 m between their bridges. A test walks through every station that has such exits, also those
you add, and another one lets the arrow lead in and out by every exit in `shared/stations.js` (Imbi has five exits, it passes). A station file without an entry in `shared/stations.js` is left out with a message now;
before, no station could be built then.

**B2 KLCC**, tried in the game: top level `escalator: 0x1c9aa0`; in `room` `column: { wide: 1.1, color: 0xa9aeb2, foot: 0x7d8387 },
screens: { frame: 0xa3abb0, header: 0x5a6268, ads: true }`. Take the own square columns out of `room.build`, keep the sign between them.
Pull request 9 has all this. New since then: `room: { edge: 0xe4e4df }` makes the ceiling over the doors pale and flat, so the 60
strips in `room.build` can go, and `build(t, { …, columns })` gets the places of the columns, so nobody has to copy the rule.

**B4 Pasar Seni**: in pull request 7 alone, Plaza Rakyat cannot be left on foot and exit D of Pasar Seni does not work. With this
branch both work, walked with the guide by day and night. Exit D is really about 59 m north of the middle, but a house of the map
(u 42 to 78.9) is in the way: take it away in `shared/stations.js` first. Exit A of AG8 moves from u -48 to -46.38, because a
column stands there. The game does not know houses or columns of the tracks: look at the picture after moving an exit.

**B1 Bukit Bintang**: `bukit-bintang-monorail` uses all of it already. Unsure in the road list: the corner moved by 7.9 m is inferred,
not measured; three points north of the crossing are a guess; the map has both carriageways there running north. Check these in
Street View.

**B6, for job 9c**: copy [tests/line.js](../../tests/line.js) to `src/stations/lines/` and change it. It has something of every part: an
office, ticket machines, gates, walls, a ceiling, seats, an entrance. It is not in the game. `npm test` tries every file in that folder at
one station of each kind of its line. Shapes from Blender work in all parts. Without a file in that folder every station is as before.

## For A: joining

First pull request 8, then the order in `docs/NEXT.md`. `shared-code` joins with `main` and with all branches of the places without a
clash, but for one line of KL Sentral: of the two `import ... from './kinds.js'` in `shared/stations.js` keep the one with `STYLE`. With
`job-4` it clashes in `src/transit/signs.js` and `stations.js` (C joins these two). The places clash with each other:

- `shared/stations.js`: keep all blocks, and put `  },` and `  {` back before the comment "KL Sentral: the Kelana Jaya Line" and
  before `id: 'pasarseni'`.
- `src/stations/hall.js`, start of `build()`: first `const ups = [...exits, ...(plan.links ?? [])].map(rect), downs = wells.map(rect);`,
  then the block `if (t.s && t.st) {` of KLCC. Delete the old line `const ups = exits.map(rect), downs = wells.map(rect);`.
- `tests/klsentral.test.js`: delete `assert.equal(siteOf(stationOf('KG16')), null);`.

## Checked

- `npm test`: 425 pass, 0 fail. `npm run build` works.
- Joined with each of these branches as they were at 10:26, everything passes: `bukit-bintang-monorail`, `place-imbi-hang-tuah`,
  `place-trx-cochrane`, `place-abdullah-hukum-bandar-utama`, `place-masjid-jamek`, `b1-helper-lalaport`, `klcc-platform`, KLCC,
  KL Sentral, Pasar Seni, `trains`, `avatar`.
- The look of a line: with no file in `src/stations/lines/` all 175 stations are the same as before, triangle by triangle and wall by
  wall. With the example: 6,864 walks from everywhere in ten ticket halls, all arrive; looked at in the game at Kelana Jaya Line
  stations (hall, platform, street, entrances of two stations below ground), by day and night, and on a phone screen on "lowest".
- Things in the halls: 1,808 walks through all 153 stations above the ground, with every free place at the end walls and on the platforms
  full, and four times more with up to 2,300 things standing all over the halls. Nobody is led back or into them, but for three
  walks at KJ4, where something stood 0.5 m before the usual ticket machines. The same 5 walks as above get stuck.
- The code was broken on purpose in 26 ways, and the tests noticed all of them.
- A test walks at 10 kinds of stations out by every exit, in to every platform, from bridges, stairs and beside the stairs, and from
  everywhere in the ticket hall. A probe over all stations above the ground: 1,808 walks, none with a jumping arrow, 5 stuck. Another
  one from every free place of ten ticket halls: 6,973 walks, all arrive.
- In the game, with the first four places joined and the guide on: Bukit Bintang out and in by both exits, by day and night, with
  keyboard and on a phone screen, also from the bridge, from the stairs and from the middle of the hall; Plaza Rakyat in by A, by day
  and night, and from its hall; Pasar Seni from its hall; Bangsar from the bridge.
- Looked at: platform of KLCC; Pasar Seni out by D; Bukit Bintang with own roof, deck, moved columns and road, by day and night,
  from the street, on the platform and out of the train, on "high" and on "lowest"; other monorail stations from the train.
- Three reviews by helpers that did not see each other, the last one of the looks of the lines. What they found is mended or stands
  under "Not checked" and "Ideas".
- The time of one game step while somebody walks, on the desktop PC, in millionths of a second: `main` 44 to 73, with the walk 63 to
  89, with this branch 64 to 95. The differences between the last two are smaller than between two rounds.

## Not checked

- A real phone, Safari, Firefox, a simple graphics chip. `npm run check:devices`: the long test of C comes next.
- The example look at the monorail, the MRT and stations on the ground: only by the tests and the walks, not with the eye.
- The game does not know houses and columns of the tracks: look at the picture after moving an exit.
- Putra Heights: the stairs of its two stations stand in each other. Old, from the map.
- Walking back in the street, the arrow can stay on a point far ahead (27 of 13,900 m in a probe). Old.

## Ideas

- A test that far exits stand clear of columns and houses, and one over all files with a `shell`.
- Walls for the roof posts on raised platforms: people walk through them. Seats and boards of a line already keep clear of the posts.
- The guide does not know the bridges that a station file adds with `doors` (Bukit Bintang, Abdullah Hukum to Mid Valley).
- What the places still ask for: a higher hall floor (Bukit Bintang), longer halls of their own above the ground (Bukit Bintang,
  Abdullah Hukum, Bandar Utama); the circle `s.r` of a station from its hall plan (KLCC, Tun Razak Exchange: each has its own lines for
  it in `hall.js`); a roof over footbridges of the map, and `steel` that works for two sites in one tile (Abdullah Hukum; `steel` is part
  of `bukit-bintang-looks`, so only after that is in `main`); one bridge with walls and a roof in `parts.js`, now built three times
  (Bukit Bintang, Abdullah Hukum, Bandar Utama); stairs to the street that bend (Imbi); a way on foot between the two halls of Hang Tuah;
  malls and links as goals of the guide (job 7).
