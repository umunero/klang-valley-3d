# Less work for weak phones (step 4 of part C, job 4a)

Branch `weak-phones`, cut from `shared-code` (pull request 10), so it goes into `main` after it. State of 25 December 2026: the code is
finished, the long test is still missing. It takes over everything from the branch `job-4` but what belongs to B5 and B6, see below.

## What is there

| What | Where | What for |
| --- | --- | --- |
| A quicker way to draw. A thing with the same surface as the last one needs only its shape and its place. On levels without shadows a surface that was in the picture before needs only the numbers that are new | `src/world/shortway.js` | most of what is saved |
| Groups and things that never move are not worked out at every picture. The size of the page is only asked for when it has changed | `resting` in `src/core/settle.js`, `src/city.js` | little |
| Tracks and stations are built in shorter pieces, because a long piece holds up a picture | `lists`, `meshing` and `surround` in `src/world/build.js` and `built.js` | fewer jerks |
| On "lowest" and "low", famous buildings are left out where they would be less than some ten dots high on this screen | `famousOf` in `src/world/detail.js` | some |
| While somebody plays, the game looks less often whether a program for the graphics chip is ready | `programs.every` in `src/world/programs.js` | fewer jerks |

`game.longWay` is still the old way to draw, for comparing: `Object.assign(game.renderer, game.longWay)` in the console.

**For everybody who makes new shapes:** `meshOf()` and `geometryOf()` take the quick way by themselves. A shape that somebody makes with
`new THREE.BufferGeometry()` gets it with `fixed(shape)`, but only if its lists stay the same ones for good. The numbers in them may
change. Without `fixed()` nothing breaks, it is only drawn the long way.

## A fault that the test found

The quick way could set up a list that had been deleted, so a thing would have been missing or wrong. It is mended. `job-4` still has it.

## How much it saves

The time the processor of the desktop PC (i7-9700K) needs to draw one picture, in millionths of a second. Imitated phone, 390 x 844, while
somebody walks and turns. The middle of five rounds in turns on "lowest", three on "low", 150 pictures each. It counts only the work of the
game itself, so other programs hardly change it. A phone needs many times as long, but for the same work.

| Level | Place | `main` (9fff47c) | `shared-code` | `weak-phones` | Against `main` |
| --- | --- | --- | --- | --- | --- |
| lowest | KLCC park | 385 | 384 | 232 | 40 % less |
| lowest | Bukit Bintang, the crossing | 498 | 535 | 341 | 32 % less |
| lowest | Bukit Bintang, the monorail | 560 | 581 | 427 | 24 % less |
| lowest | KLCC, the station | 252 | 278 | 236 | 6 % less |
| lowest | Bangsar | 66 | 75 | 63 | 5 % less |
| low | KLCC park | 603 | 595 | 486 | 19 % less |
| low | Bukit Bintang, the crossing | 690 | 695 | 493 | 29 % less |
| low | Bukit Bintang, the monorail | 734 | 771 | 574 | 22 % less |

So it saves most where there is most to draw. One step of the game takes 31 to 120 millionths, up to 28 more than in `main`. That comes from
the pull requests 8 and 10 below this branch. At Bangsar it uses up what the drawing saves.

## The fault that NEXT.md tells about

At full speed the branch `job-4` seemed slower than `main` at Bukit Bintang (1.6 and 2.4 ms for a picture against 0.9 and 1.4). That cannot be
seen in the time of the processor. The old numbers came from a clock, and that also counts what other programs do meanwhile.

## Looked at and left alone

- **The small map.** Painting it less often would save almost nothing: on an imitated weak phone it takes 1 ms, six times a second while
  somebody walks. That is 0.7 % of the time. While they stand still it is not painted at all.
- `toil` in `src/core/settings.js` decides how a weak phone starts. It has to be measured anew, with a PC that does nothing else.

## For B5 and B6

`job-4` also changed `src/transit/trains.js` and `src/life/people.js`. These are yours, so this branch leaves them alone. C puts that in again
when the new trains and the avatar are in `main`: all trains send their numbers in one list, trains outside the view are skipped, and their
shapes get `fixed()`.

## Checked

- `npm test`: 444 pass, 0 fail. `npm run build` works.
- **The quick way sets up the same as three.js itself**, for every single drawing: `tests/shortway.test.js` compares both on a pretended
  graphics chip that knows all lists, pictures and numbers. With 32 kinds of changes and 13 rare cases. The code was broken on purpose in
  69 ways, and the test noticed 68. The last one is a choice: devices with shadows keep the usual way.
- **The pictures are the same**: quick and long way, 81 of 81 pictures, dot by dot.
- **The pictures are the same as on `shared-code`**, on all four levels, three directions each: the crossing and the monorail at Bukit Bintang,
  KLCC park and station, Bangsar, Alor, the halls, Masjid Jamek and Tun Razak Exchange, on "high" also at night, and with a train at the
  platform. What is left are single dots at the edges of buildings and what moves by itself (clouds, trains, the player breathing). The old
  version against itself shows the same.
- **Nothing comes later:** after a jump to another place everything around the player is there after the same time, on "high" and on an imitated
  weak phone (six times slower, "lowest"). Tun Razak Exchange: 812 ms against 833, KLCC station: 569 against 590, the middle of nine rounds.
  A station is built in more and shorter pieces, but takes the same time in all.

- **Read by a second pair of eyes**, which had not written it: about 300 sessions of 100 pictures each with the game's own stations, tracks, signs
  and plants, quick way against long way, no difference. It found two small things, both mended: on large screens a few famous buildings
  went too early, while still 20 dots high, and two lines made a new list at every picture. Measured again afterwards in three
  rounds: the final version costs no more than the one in the table (lowest 241, 352, 388, 170 and 67, low 461, 486 and 537).

## Not checked

- `npm run check:devices` and the long test: they need a PC that does nothing else.
- A real phone, Safari, Firefox, a simple graphics chip.
- How much the shorter pieces help against jerks. The long test shows the longest picture.
