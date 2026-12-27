# What the MacBook made, and how it goes together

For the leader (A) and for the session that looks after the shared code (C). Written on 25 December 2026 by the session that leads B1 to B6.

**The owner said yes.** On 25 December 2026 they were asked "May everything go into `main`, Bukit Bintang too?" and answered "Yes, all" (about 15:37). They were told before
that `walks` is not joined yet, and what was not checked (see below). Nothing is in `main` yet: A does the joining.

## The order

Steps 1 to 15 were tried in this order, with the last commits of 25 December 2026, 15:40. The table is newer than the one in `docs/NEXT.md`.

| | Pull request | Branch | What it brings |
| --- | --- | --- | --- |
| 1 | 8 | `claude/intelligent-rosalind-d60f31` | the walk at Masjid Jamek |
| 2 | 25 | `bukit-bintang-looks` | Bukit Bintang: the streets and the station below them |
| 3 | 6 | `claude/place-klcc-e5a298` | KLCC |
| 4 | 5 | `claude/place-kl-sentral-80661d` | KL Sentral and Muzium Negara |
| 5 | 10 | `shared-code` | the code that all stations share |
| 6 | 21 | `roof-light` | grey looks grey under the roofs, small faces of one plane no longer flicker |
| 7 | 23 | `exits-clear` | faults that were found at all stations, and this page |
| 8 | 7 | `claude/place-pasar-seni-312d2f` | Pasar Seni, Merdeka, Plaza Rakyat |
| 9 | 9 | `klcc-platform` | the platform of KLCC |
| 10 | 26 | `bukit-bintang-monorail` | the monorail station of Bukit Bintang |
| 11 | 11, 12, 13, 15 | `place-abdullah-hukum-bandar-utama`, `place-trx-cochrane`, `place-masjid-jamek`, `place-imbi-hang-tuah` | four more places |
| 12 | 14 | `trains` | a look of its own for the trains of each line |
| 13 | 16, then 17, 18, 19, 20 | `lines-kelana-jaya`, `lines-ampang-sri-petaling`, `lines-monorail`, `lines-mrt`, `lines-shah-alam-klia` | a look of its own for the stations of each line |
| 14 | 24 | `avatar` | the traveller in a batik shirt |
| 15 | 22 | `weak-phones` | the work of C: less to do for weak phones |
| 16 | none yet | `walks` | the work of C: ways on foot between the lines. **Not tried**, it needs more than keeping lines, see below |

Pull requests 25 and 26 are new since 15:39, because the owner wanted to see Bukit Bintang first. Their branches did not change.

## Where they clash

Everything else joins by itself. In each place both sides stay:

- **`shared/stations.js`**, steps 4, 5, 8, 11 and 13 (`lines-shah-alam-klia`): keep the blocks of both sides. Where git cuts a block in half, `  },` and `  {` go between
  them. In the line `import { AREA, ... }` the longer one stays (with `STYLE`).
- **`src/stations/hall.js`**, start of `build()`, step 8 and `place-trx-cochrane`: first the line with `plan.links`, then the block `if (t.s && t.st) {`. The old line
  `const ups = exits.map(rect), downs = wells.map(rect);` goes.
- **`src/stations/hall.js`**, the hanging boards, step 13 (`lines-kelana-jaya`): the longer line `if (rear) { const rh = Math.min(0.9, h - 0.08); ... }`, and right after it
  `else if (low === undefined) quiet(b, 0.05, y, y + h, w / 2, night);`.
- **`tests/klsentral.test.js`**, after step 8: take out the line that expects nothing for `KG16`. Git does not see this one, the test fails.
- **`src/stations/index.js`**, step 15: the lines with `boards[0]` and `boards[1]` stay, but the glass is made with `yield* meshing(g, stations.glass)`.

**`walks`** (4641f84 of 15:28, which holds pull requests 8, 10 and 21 already) clashes with steps 1 to 15 in six files: `shared/stations.js`, `src/city.js`,
`src/stations/README.md`, `src/stations/hall.js`, `src/transit/stations.js` and `tests/klsentral.test.js`. Most of it is of the same kind, but one fault was mended twice, on the same afternoon and without knowing of each
other: the rods of hanging boards that end below the roof. Commit 0ba50e6 of `walks` works the height out from the usual roofs and from `high` of a look; pull request 23
measures it on what the shell really draws, so a look need not say anything, and does it for the boards over the stairs too. Both are needed, because only `walks`
looks after the halls and the ways on foot. My proposal for `hanging()` in `src/transit/stations.js`: the options of 23 with `top` as one more, and a rod ends at `over(...)`,
or else at `top(...)`, or else after 1.1 m. Then `tests/boards-hang.test.js` and `tests/rods.test.js` both have to pass.

## What was checked with everything joined

Two states. The first is steps 1 to 14, the second steps 1 to 15 in the order above.

- **Tests:** 769 of 769 in the first (15:24, with 25431c2 of `place-imbi-hang-tuah`), 788 of 788 in the second (15:26, with that commit too, after the line for `KG16` is out). Both build.
- **Speed**, `npm run check:devices` on the MacBook Air M5 with the first state, 15:07 to 15:14, nothing else running but a service of macOS (storage) that takes one
  to two cores at times: weak phone, cheap phone, good phone, tablet, old laptop, laptop and desktop 60 pictures a second, 99 to 100 % even. Very weak phone 57 (light version). The same as
  at 13:20, before the last rounds.
- **All 175 stations** by scripts, with the second state: no station stands in a building of the map, nothing lies across the head of the stairs to the street, and no train goes
  through anything. Left are:
  - 26 kinds of spots where two faces of different colours lie in one plane, the largest at Bukit Bintang, Tun Razak Exchange, Merdeka and Pasar Seni;
  - five name boards of the monorail at KL Sentral, Hang Tuah and Imbi that stand a little above the rail they should rest on, and three lamps at Imbi that touch nothing;
  - an upright sign that touches nothing at Dang Wangi and at Kampung Baru;
  - the things under "Faults that are left".
- **Exits**: at the 22 stations with buildings of their own, no wall stands between the stairs to the street and the station. Exit E of Imbi was inside Berjaya Times Square
  until 25431c2.
- **Pictures** of all lines by day and by night, of the footbridges and of the avatar, in the first state. The page had no errors.

The scripts are on the branch `station-checks`, in `scripts/stations/`: `node scripts/stations/all.mjs` runs them all in about 70 seconds. They are not ready for `main`,
nobody has tidied them yet.

## Not checked

- Real phones and tablets, Safari and Firefox. The iPhone comes last, once for everything.
- The simple graphics chip of the Surface.
- A ride along every line from end to end, with all stations and trains joined.

## Wishes for the shared code

They stand with more detail in the handover page of each line. The same wish came from more than one line where two names are given.

**Small options for a look** (`src/transit/stations.js`, `rooms.js`)

1. The code of the station in the tools of `shell` and `outside()`, as `t.station` (Shah Alam and KLIA, Monorail). Today a line needs a file of its own for each
   station with a different roof, and no roof or deck can carry the name of its station.
2. Colours for the exit boards and for the hanging boards, also different ones above and below the ground (Kelana Jaya, Ampang). The newer halls of the Ampang and Sri
   Petaling Lines have green exit boards, the older stations below the ground red hanging boards.
3. A colour for each station without a file for each: `room.wall` and `seat` could take `{ PY20: 0x5d9d50, … }` (MRT).
4. Colours for the platform doors: frame, leaf and rail (MRT). In reality black on the Kajang Line, orange and yellow on the Putrajaya Line.
5. `t.posts` is empty at stations with a vault, so nothing keeps clear of posts that a look adds (Shah Alam, Monorail). A list of the roofs, `{ from, to, posts }`, would
   also spare the roof piece its guess (Kelana Jaya).
6. The other stations of the same hub in `t.s`, for the map of the line: it cannot mark Masjid Jamek, KL Sentral and Pasar Seni as places to change (Kelana Jaya).
7. A light for ceilings of halls, as the trains have. A dark ceiling is nearly black on the simplest level (Kelana Jaya).
8. Deeper places for counters in halls on the ground: 1.2 m there, 2.4 m elsewhere (Kelana Jaya).

**Faults that are left**

9. Done with issue 34 (27 December 2026): nobody walks through the posts of a roof any more, the usual one or that of a line. Between two tracks they stand at least 4.15 m before the head
   of the stairs now (`pastHead()` in `shared/station.js`). They are `thin` in `src/world/solids.js`: people and the guide go around them, the camera looks past them, so it does not jump.
10. Done with issue 34: the handrail in the middle of all nine wide stairs is `thin`, too, and the guide leads along the side one walks on (`split` and `other()` in `src/transit/passage.js`).
11. The boards with the direction at Cochrane and Tun Razak Exchange (Putrajaya Line) hang behind the side of the stairs, so nobody can read them.
12. The board of an exit at a station on the ground hangs 0.4 m beside its post when the street is less than 0.4 m below the hall: Jalan Ipoh.
13. The monorail has no lid between its two beams except where a look draws one. It belongs into `track.js`.
14. The stations below the ground have only the room with the platforms. Real halls there, like the teal wall at Titiwangsa, cannot be built yet.

**For the shared pieces of the looks** (`src/stations/lines/parts.js`)

15. Columns: a second colour for the top (Taman Suntex, Metro Prima, UPM), a sign on the faces along the hall, rows in metres.
16. Floors with inlays, and a guide path that runs at a slant as on the photos of the Kajang Line.
17. Roofs: an arch with trusses and a strip of glass, and a vault with colours of its own.
18. Gates: a sign above them, and the steel cabinet with red flaps of the Shah Alam Line.
19. `stands.board`: an advert on both sides. Today the back is a black board.
20. A place for code that two files of one line share. A new file in `lines/` is read as a look.

**For whoever writes a look:** the dev server does not see a new file in `src/stations/lines/` until it starts again, or until `src/stations/index.js` is touched.
