# Handover: Maluri (KG22 and AG13), 27 December 2026

Made by session B7 on the Mac, 25 and 26 December 2026, and by the leader in the cloud on 27 December 2026.
What matches the real place and what does not, with the source of each: [maluri.md](../places/maluri.md).
Everything that is read from pictures says "by eye" there (heights are good to 1 or 2 m).

## Where it stands (27 December 2026)

It comes into `main` with [pull request 77](https://github.com/umunero/klang-valley-3d/pull/77), from the branch `main-q0kjph`. The old branch `place-maluri` is contained in it and not needed any more.

- The owner said "Maluri next". Photos of the whole way through both stations were found (KL Walk Guide), and with them the covered way, the hall of glass at the head of the long escalator and the
  roof of the LRT station were built anew.
- **The ticket hall of the MRT is built anew, too**, after the owner's yes to a simple plan ("Build plan 1"). What the real one looks like, and what differs:
  [maluri.md](../places/maluri.md#the-real-ticket-hall-measured-on-27-december-2026).
- **The next step is the owner's:** to merge it. GitHub Pages is on, so the game goes online with that.

### Together with pull request 76

Pull request 76 (nobody walks through the posts of the roofs and the handrails of wide stairs) and this one change the same line. Whichever comes second needs four small things. They were tried on 27 December 2026
in a copy, with pull request 75 in it, too: all 1,865 tests pass there, and the build works.

1. `src/transit/walks/plan.js`: take the line of this branch (`u0, u1, v0, v1`), and write `rail: true, split: half * 2 > WIDE` in the next one.
2. `src/stations/maluri/lrt.js`: `roof()` gets `post`, too, and calls `post(u, v, COLUMN.r)` for the columns near the stairs, before `continue`. In this branch alone one walks through those, as through all posts
   near stairs without pull request 76.
3. `tests/thin.test.js`: 10 flights in place of 9. The new one is the long escalator of Maluri.
4. `tests/maluri.test.js`: what it gives to `lrt.shell.roof()` needs `post() {}`, too.

## What is there

The MRT station **KG22** (Kajang Line, under Jalan Cheras) and the LRT station **AG13** (Ampang Line, raised), 150 m apart, with the way on foot
between them, and what both lead to.

- **Exits of KG22:** A (Jalan Cheras and Jalan Jejaka), A2 (the end of the passage to AEON), B (Jalan Cheras, Sunway Velocity side), D (the east side,
  Park and Ride). The old data had A in the wrong place and no real A2; C is the link, not a street exit. The four pavilions follow the buildings of
  the map and the photos: flat white roof, glass, slanted pale columns, black stone base, name beam, mosaic panels.
- **The ticket hall of KG22** to walk through (`tests/maluri-hall.test.js`), like the real one: the paid hall over the island platform with a row of five gates in the north beside a round white counter;
  behind them the north hall with three ticket machines, the corridor to Pintu A and AEON, and the way to Pintu B; along the paid hall a **free aisle** behind a fence of glass, which leads past a
  wall of coloured tiles to Pintu D; a second row of gates that stands **along** the hall, for Pintu D; in the south-west the arm to Entrance C.
- **The walk between the lines** (`src/transit/walks/maluri.js`, `tests/maluri-walk.test.js`): up the long escalator in the **house of Entrance C**, a
  landing, the covered way over Jalan Cheras with the three bends of the map, a short walk, and a door in the north wall of the LRT hall. It stays
  behind the gates at both ends. All four trips (both platforms, both directions) are walked by the real guide in the tests, with the lesson, and the
  signs alone lead the right way (the tests of `walkTests`: gaps, seams, signs read from the way, who comes from the street).
- **The house of Entrance C** (`link.js`): the L of the map (61 m along Jalan Cheras), a dark windowless wall with a white foot, mosaic panels, a glass
  pavilion at the south end where the covered way leaves. Solid all round, so nobody walks into it from the street.
- **The hall of glass** in it, at the head of the long escalator (`glasshall.js`): one walks everywhere in it, and sees the street through the panes. From outside one sees its floor, ceiling and back wall.
- **The covered way** (`bridge.js`): glass on both sides from the floor to the ceiling, white columns and grey posts, steel rails, a flat roof. It lies in the shade of that roof and of the LRT station. In the hall of glass the low sun shines in through the panes.
- **AEON Maluri**, both wings (by a helper session, `aeon*.js`): the New Wing with its tower, X lattice and magenta name (glows at night), the Old Wing
  with its slots and doors, tactile paving and covered walkways from A, D and B.
- **Sunway Velocity Mall** (`velocity*.js`): the south wall, the orange drum with the dome and the name, the hotel tower, the covered footway, the covered
  escalator of 34 m and the bridge over Jalan Cheras with its name. A link in `shared/stations.js` holds the walls of the escalator.
- **SMK Yaacob Latiff** (`school*.js`): seven blocks, the mustard wall along Lorong Peel, fence, gate, guardhouse and flag.
- **Bus stops, parking, signs, yellow paving** (`street.js`, `entrances.js`).
- **AG13 has the look of the Ampang Line, with a roof of its own and white columns** (`lrt.js`). The beams of the ceiling of its hall stop at the door of the way to the MRT (`ceiling.js`, see below).
  Its street exit is at the east end, where the map has it.

## How it is built

| File | What |
| --- | --- |
| `src/stations/maluri.js` | The file of the place: x 1640, z 3560, r 330. Looks (the MRT from `kajang.js`, the LRT from `ampang.js`), `walk` (the look of each leg), `far` and `near`. |
| `src/stations/maluri/plan.js` | The rooms of the MRT hall as numbers (the planner and the lesson use them too): rooms, wells, gates, fences, exits, the link C, and where columns, counter, machines and office stand. |
| `hall.js` | The look of the ticket hall: which thing stands where, the lamps, the strips for the blind. |
| `hallboards.js` | Its signs (`SIGNS`: what each says on both sides) and pictures: the coloured wall, the screens, two maps, the posters. |
| `hallthings.js` | What only this hall has: the counter, the fence of glass, grey walls, lifts, the entrance of AEON, lamps. |
| `src/stations/hall/lines.js` | Shared: rows of gates and fences across a hall or along it, and which rooms they part. |
| `boards.js`, `wrap.js` | All pictures of the place in one list; the skin of the pavilions. |
| `entrances.js`, `street.js` | The pavilions of A, A2, B, D, bus stops, parking, paving. |
| `building.js` | The house of Entrance C as numbers: its own axes (a along Jalan Cheras, c across), its outline, the heights of the hall of glass, the opening for the covered way. |
| `link.js` | The house of Entrance C from outside (the `up` leg of the walk). |
| `glasshall.js`, `bridge.js` | The hall of glass (the `landing` leg) and the covered way (the legs `bridge`, `turn`, `door`), inside and outside. |
| `lrt.js` | The roof and the columns of the LRT station. Everything else comes from `lines/ampang.js`. |
| `ceiling.js` | `aboveDoors()`: the ceiling of AG13 without beams over the door of the way on foot. |
| `aeon*.js`, `velocity*.js`, `school*.js` | The places around. `*-near.js` hold what is built only near (small things), `school-data.js` the numbers. |
| `src/transit/walks/maluri.js` | The walk: the bends and ends from the map (`BEND_1`, `BEND_2`, `END`), the signs, the 88° corner, `by: null`. |
| `shared/stations.js` (block `maluri`) | Exits, `hide` circles for the map buildings the file builds itself, `cut`, `drop` of the map's covered way, `style` of the malls, the link of the Velocity escalator. |
| `tests/maluri.test.js` | The house (outline, solid, opening, triangles), the exits against the map, the roof of the LRT station (covers the platforms, hangs over the heads, no column over a stair). |
| `tests/maluri-hall.test.js`, `tests/maluri-walk.test.js` | The hall of KG22 and the walk, as for Pasar Seni. |
| `tests/roofs.test.js` | For all four ways on foot with raised pieces: the sun does not shine through their roofs, and never on the long escalator of Maluri, which lies in a house without windows. |
| `tests/maluri-floor.test.js` | Where one can walk in that hall, step by step: from the trains to the streets only through the gates, to the LRT without them, and nothing stops people that they do not see. |

### The numbers of the walk

- The real escalator is about 47 m; ours is 29 m (the game goes 1.6 m along for each metre up). So the arm of the MRT hall is about 11 m longer than the real one, and
  the top of the escalator is where the real top is: 9 m before the end of the steps in the map, because the photo of the hall of glass was taken there. The covered way is as long as the real one (99 m).
- In the hall of glass one may walk everywhere: the leg has a `box`, see `src/transit/walks/plan.js`.
- The columns of the LRT station stand every 9.3 m, but not over the opening of a stair, and not within 4 m of its head: the camera is behind who walks, and a column would stand between.
- Gate rows and fences stand where two rooms touch, at `28 / (1 + 6.827e-6)` m and the like (`exact()` in `plan.js`), because the `tx, tz` of the stations have 5 digits (their length is 1.0000034, not 1): the edges of the
  parts of the walk and the gates meet to a millimetre only with that factor.
- The first bend of the map is 93°; it is built as a clean 88° corner, because with 93° the guide at the end of the landing shows the bridge as a way back.

## How to look at it

`npm run look -- scripts/views/maluri.json` shows the MRT station, `npm run look -- scripts/views/maluri-lrt.json` the hall of glass, the covered way and the LRT station. With `--hour=21` by night, with
`--level=lowest` as weak devices see it. The lists in [maluri-views.json](maluri-views.json) were made for a tool of the Mac that is not in the repository; they say from where AEON, Sunway Velocity, the school and the
entrances were looked at.
**Routes on foot:** [maluri-routes.js](maluri-routes.js) is a bot for the console (start the game, press Start, paste the file, `await maluriRoutes()`).
It walks the player from every exit to the doors of AEON and Sunway Velocity over the real ground and says `ok` or `FAIL` for each route.
Run it again after a change in `solids`, the ground, the city tiles or the escalator links (`links` in `shared/stations.js`).

## How it was checked (27 December 2026)

In the cloud, with `node` and a hidden Chrome without a graphics chip.

- **`npm test`: 1,823 of 1,823 pass** on the branch joined with `main` (`2849aee`), **`npm run build` passes**.
- **The ticket hall** was compared with a photo of KL Walk Guide (the gates in the north, on the way out) from the same spot and with the same lens: the camera of the photo was worked out from the columns,
  the machines and the tiles. Columns, machines, office, counter, lamps and the sign lie where they lie there.
- **Pictures** of all rooms and ways of both stations by day and by night on "high", those of the way and the LRT station also on "lowest". The hall of glass, the covered way and the roof of the LRT station were
  compared with the photos of KL Walk Guide from the same spots.
- **Routes on foot** (the bot of [maluri-routes.js](maluri-routes.js)): all eight reach their goal, also from the new street exit of the LRT station.
- **Practice trips** with the guide and the lesson (`node scripts/practise.mjs Cochrane "Pandan Jaya" --level=lowest --size=480x320 --seconds=280`): from Cochrane to Pandan Jaya and back, each with the
  change at Maluri on foot. Both arrived, no errors. With a window of 320 x 240 the lesson does not get to its end: too small.
- **Not checked:** how smooth it is (no graphics chip there), a real phone, Safari, Firefox.
- **A thin bright line on the dark wall of Entrance C in pictures from the cloud is not in the game.** The program that draws there without a graphics chip lets the edge of a wall come through another wall
  in front of it when it smooths the edges. A test with two walls and nothing of the game shows the same, and without smoothing it is gone: `npm run look -- … --edges=rough`.

## How it was checked (26 December 2026)

On the Mac, with Chrome and `node`, through the queue. Not on a phone, in Safari or in Firefox.

- **`npm test`: 1094 of 1094 pass** on the branch joined with `main` (`9914005`, 26 December 2026). The tests of this place: `tests/maluri.test.js` (5),
  `tests/maluri-hall.test.js` (4), `tests/maluri-walk.test.js` (the walk, four trips, both ways, and the signs read from the way). The triangle limits of
  `tests/stations.test.js`: hall 3705 (limit 7000), entrance C 1448 (474 on weak devices), the places around 6406 far (1802 weak) and 10586 near (3492 weak).
  `tests/passages.test.js` counts five ways on foot now (was four).
- **`npm run build` passes.**
- **The checks for all 175 stations** (`all.mjs`, 70 s): nothing at AG13 but the signs of 1.6 x 0.64 m that ten stations of the Ampang look have. KG22 shows what other
  stations show too: `flicker`: the steel fence of the gates and the wall behind it, back to back (3.8 m2; KG15, KG16 and KG17 have the same); `loose`: the dark box of
  the pavilion A2 and 26 blue bollards on the ground; `walking`: the side panels of the escalators beside the stairs of A and D (6.4 x 4 m, as at Pasar Seni, KG16) and
  the heads of the stairs of A, A2 and B. `trains`, `houses` and `stairs` name nothing.
- **Pictures** (hidden Chrome, port 5187, `high` and `lowest`, day and night): the four pavilions, the house of Entrance C from the road and from the south,
  the covered way from below, AEON from five sides, Sunway Velocity (drum, footway roof, escalator, bridge), the school, the LRT hall from the street and inside (the door
  with its board, from three places), every piece of the walk from KG22 (`ways.mjs`, day and night) and from AG13. Everything on the list is seen at full size at
  least once. What looks wrong but is not: bare ground while the Mac is busy, a tree in front of the lens, the camera inside a wall.
- **Routes on foot, by the real way** (the bot of [maluri-routes.js](maluri-routes.js) in the built game, hidden Chrome, 26 December 2026): all 10 routes end within 0.5 m
  of the goal. KG22 exit A and exit A2 to the door of AEON (18 s, 1 s); KG22 exit D to the shop entrance of AEON by the paving of the map (32 s); KG22 exit B and exit A
  to the door of Sunway Velocity: over the open ground to the foot of the escalator, up the 34 m escalator (the `links` entry), over the footbridge to its north end,
  5.80 m above the ground (92 s, 77 s); AG13 exits A and B to the door of AEON (60 s, 53 s) and to the door of Sunway Velocity (129 s, 120 s); and from the door of
  Sunway Velocity down the escalator back to KG22 exit B (92 s). Where the map has a footway the bot walks the paving, where it has not it searches a way in cells of
  1 m, with a body of 0.4 m (the player has 0.32). The first runs found nothing wrong at Maluri: the bot was stuck at the corner of a building of the map (1572, 3595), because its own search let the path cut a corner. The search now keeps 0.4 m away from walls and tests three points between two cells.
  This shows that nothing shuts the way. It does not show that the way is the shortest or that the signs lead there: the signs of the ways to the street are in
  the tests of the hall. Inside the buildings nothing is built, so "the door" is the apron or the footbridge end.
- **Not checked:** a real phone, Safari, Firefox; `npm run check:devices` (only the lead runs it); the speed on a weak graphics chip (only triangles are counted);
  AG13's exits (generic); the inside of the buildings (not built).

## Needed from the shared code

Nothing here blocks the place. These are things the shared code could do better; I did not change them (except the two small ones in the first rows).

1. **Done, small:** `src/transit/walks/plan.js`: the new option `place.by` (default 1.7, so unchanged) moves the hanging signs of the second platform; `by: null`
   leaves out the generic signs there. The platform of KG22 is an island of 7.4 m, so the generic signs would hang over the first one. And `src/transit/passage.js`:
   `PLACES` has `MALURI`.
2. **The beams of the Ampang ceiling run over the doors of a way on foot.** `beams()` in `src/stations/lines/parts.js` draws a beam along each wall and one across
   every 3.6 m, 0.4 m deep (2.93 to 3.33 m). The boards on the frame of a door (`frame()` in `plan.js`, from PR 56) hang from 2.77 to 3.13 m, so the beam along the
   wall hides their upper half; `tests/readable.test.js` fails for Maluri. It did not fail for the other places because their doors are in the end walls, where
   no beam runs. **I cut the beams at the door in `maluri/ceiling.js`** (`aboveDoors()` wraps `inside.ceiling` and takes the doors from `plan.doors`). Better in shared
   code: `room.clear` of `hallInside` (`src/transit/stations.js`) should leave out the doorways of `plan.doors` for beams, or the frame boards should hang
   under the beams (`strip` = 2.93 instead of the 3.35 of the `upper` part). Any Ampang-look hall with a door in a long wall will meet this.
3. **One `signs`, one `seat`, one `escalator` per file.** The place has two stations with two lines. The file takes the LRT's `signs` and the MRT's `room`, `seat` and
   `escalator`. A `signs[lineId]` (and the same for `seat`, `escalator`) would let each station look like its own line without the file choosing.
4. **Station `tx, tz` have only 5 digits**, so their length is not 1 (here 1 + 3.4e-6). Parts of a walk that should meet differ by a fraction of a millimetre, and
   the test of the gaps sees that. Round the frames to unit length when the stations are made, or give more digits.
5. **Done:** `tests/known.js` lists Maluri.
6. **An exit must be named by a letter and a digit at most** (A2). The boards of the exits (`pintu…`) can say more than the name; the old data's "AEON" was not usable.
7. **The piers of the bridge to Sunway Velocity** are generic grey; the real ones are red-orange. A colour option for bridge piers (`style` in `shared/stations.js`) would do.
8. **The red base and the blue name sign "MALURI" of AG13** seen from the street are not in the Ampang look (`shell`); not built.
9. **`wrap.js` buries its ground band on slopes** (the helper's `Skin` follows the ground); the pavilions A and A2 could look newer (cream tiles, a mosaic wall).
10. **Done (27 December):** rows of gates **along** a hall, fences of glass between two rooms that touch, and rows of any lanes. The plan of a hall says it with `fences`, `own` and lines
    `{ v, u0, u1 }`, see [src/stations/README.md](../../src/stations/README.md). The guide, the lesson and the ways on foot read the same lines.
11. **Found, not a fault: the "floating grey slab and thin dark line in the sky"** of some pictures. Rays through the pixels in the built game hit the buildings mesh of the
    tile, not a file of this place. The camera of those pictures (1840, 1.7, 3600) stood *inside the footprint of the AEON Old Wing*, a solid building of the map (its walls
    are in `solids`, so a player cannot get there). From underneath the roof is not drawn: one sees the sky, a box on the roof (the slab) and the long edge of
    the south-east wall (the line). From the roof, from the street and in the overview, the building is closed. No change needed. Take such pictures from outside the footprint.

## What is open at Maluri

- In the ticket hall of the MRT: what no photo shows is a guess (how Pintu B and Pintu D go up, the door of the toilets, how far the coloured wall goes, the pane beside the gates). Not built: the big
  advertisement in the corridor to AEON, the white signs "Platforms" over the heads of the escalators (the blue signs to the lines hang there), the small boards of the shops.
- Not built at the LRT station: the pale tower beside the platform (its place is not known), the white board "MRT, AEON Maluri, SBK 22" over the door to the covered way, the red base and the blue name sign.
- The floor, the wall and the benches of its platform are the ones of the line: no photo shows the real ones. The roof is longer than the real one, because the trains of the game are 117 m long.
- The green signs "KELUAR" in the covered way are not built. The lift and the stairs beside the long escalator are not built (`highway=steps` in the map).
- Inside AEON and Sunway Velocity nothing is built (the doors are to walk up to).
- Entrance B has no street way to AEON (Jalan Cheras lies between and the map has no crossing); the real way is the passage under it. The way from A to the
  apron of AEON is by eye.
- AEON Old Wing is 16 m high; the real one is 18 to 21 m (an entry `tall` `[1858.02, 3534.05, 3, 20]` and changes in `aeon-old.js` would do it).
- The public blue arched footbridge (79 m, to the Park and Ride) is not built. It is a different bridge from the covered way.
- The names of the bus lines on the boards of the stops are not known.
- Not looked at in the game by the owner or on a real device; only in hidden Chrome.
