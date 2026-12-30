# Less work for weak phones (step 4 of part C, job 4a)

In `main` since 25 December 2026. The long test is still missing. It took over everything from the branch `job-4`; the trains and the player came
later, on the branch `fix-trains`, see [below](#the-trains-and-the-player-issue-29).

## What is there

| What | Where | What for |
| --- | --- | --- |
| A quicker way to draw. A thing with the same surface as the last one needs only its shape and its place. On levels without shadows a surface that was in the picture before needs only the numbers that are new | `src/world/shortway.js` | most of what is saved |
| Groups and things that never move are not worked out at every picture. The size of the page is only asked for when it has changed | `resting` in `src/core/settle.js`, `src/city.js` | little |
| Tracks and stations are built in shorter pieces, because a long piece holds up a picture | `lists` and `meshing` in `src/world/build.js` and `built.js`, `whole` in `src/world/squares.js` | fewer jerks |
| Of a large shape only the pieces are drawn that are in the picture, see [triangles](triangles.md) | `src/world/squares.js` | less for the graphics chip: 39 % fewer triangles on "lowest" |
| On "lowest" and "low", famous buildings are left out where they would be less than some ten dots high on this screen (since 30 December 2026 also on "medium" and "high", where they would be less than five) | `famousOf` in `src/world/detail.js` | some |
| While somebody plays, the game looks less often whether a program for the graphics chip is ready, and there are some pictures between two of them | `programs.calm` in `src/world/programs.js` | fewer jerks |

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

## The trains and the player (issue 29)

This was left out at first, because the new trains and the avatar were not in `main` yet. Now it is done, on the branch `fix-trains`:

- **All numbers of the cars in one list.** Every shape of a car had three lists (place and direction, doors and slope, colour), and all of each was sent to
  the graphics chip at every picture. Now it is one list for each shape, and only the part with cars in it is sent. That also leaves less behind for the browser
  to clear away: 367 bytes a picture with four shapes in use, not 1,584.
- **A train out of sight is skipped as a whole.** Before, each of its cars was worked out first, and of two trains in three none of them could be seen.
- **The shapes of the trains and of the player** take the quick way: `fixed()`. At the monorail station of Bukit Bintang 3.6 of 53 things in a picture still took the long
  way, at Bangsar 7.2 of 40. Now it is almost none.
- **The body of the player rests** while somebody looks through its eyes: 0.4 instead of 5 millionths of a second at every picture. It still feels what happens, so it stands
  right as soon as one sees it again.

One list for all shapes together was not done: every shape would need a fixed place of its own in it, so its parts would still be sent one by one.

What the processor needs for one picture, measured as above, the middle of five rounds in turns:

| Place | lowest: before | now | | low: before | now | |
| --- | --- | --- | --- | --- | --- | --- |
| KLCC park | 333 | 264 | 21 % less | 362 | 288 | 20 % less |
| Bukit Bintang, the crossing | 457 | 424 | 7 % less | 549 | 469 | 15 % less |
| Bukit Bintang, the monorail | 526 | 455 | 13 % less | 472 | 326 | 31 % less |
| Bangsar | 354 | 285 | 19 % less | 253 | 213 | 16 % less |
| KL Sentral, the platform of the LRT | 487 | 426 | 13 % less | 338 | 279 | 17 % less |
| Plaza Rakyat, the platform | 546 | 470 | 14 % less | 523 | 332 | 37 % less |

Before is `main` of 25 December, 17:45. The PC was half busy with other things, so a single number may be 10 to 20 % off, but it is less in all twelve rows. One step of the game
takes 1 to 29 millionths less, too.

Checked:

- `tests/trains-drawn.test.js`: every car that can be seen is drawn where it is, with its doors, lamps and colour, at 84 places of all lines; the graphics chip has the numbers
  of each of them; no train is left out that can be seen or whose shadow can; the platforms and the sound know the trains wherever one looks; one list for each shape; the
  quick way for trains and player; nothing is worked out for trains out of sight. The real three.js draws them on a pretended graphics chip. 19 faults put into the code
  on purpose, one at a time: a test notices each of them. In `tests/shortway.test.js` the quick way sets up the same for them as three.js does.
- Old and new side by side in the game, with all trains and the player at the same place in both: 140 pictures at seven places, on "lowest", "low" and "high", by day and by night,
  in the street, on platforms and through the eyes of the player. 137 are the same dot by dot. The other three, all on "high", differ in single dots at the edges of shadows, at
  most 0.04 % of the picture; `main` against itself does so, too, up to 0.15 %. Who compares pictures like this: wait until the map is loaded, and put the player at
  exactly the same place. 0.02 mm are enough for single dots all over the picture.
- Read by somebody who had not written it: the old and the new trains on two pretended chips are the same in 6,829 pictures from places by chance, the body of the player
  in 428,844 poses. They found no fault that one would see, but that no test looked at what reaches the chip, and a small list that was made anew at every picture. Both are mended.

Not checked: whether a weak phone now shows more pictures a second. That needs a PC that does nothing else, and comes with the long test.

## Looked at again (28 December 2026)

- **While the screen is dark for a jump, the city is drawn only twice a second**, not at every picture (`blind` in `src/city.js`). So there is more time for building what is new. Five jumps on
  "lowest" with a processor four times slower: 24.6 and 24.8 s together before, 19.6 and 19.7 s now. The longest standstill afterwards is the same.
- **What is left for one picture** on "lowest", before the monorail station of Bukit Bintang, while somebody walks: 1.4 ms on the computer in the cloud. Drawing takes 0.74 of it, the step of the
  game 0.44, the small map 0.07, style and layout of the page nothing. 73 things need 298 calls to the graphics chip: one for the place, one for the shape and one to draw. The most
  expensive function takes 4 %. So nothing stands out any more. Who wants more has to draw fewer things, or has to look at a real phone.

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
