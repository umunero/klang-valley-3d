# Handover: Maluri (KG22 and AG13), 26 December 2026

Branch `place-maluri`, no pull request (the lead opens it). Made by session B7 on the Mac, 25 and 26 December 2026.
What matches the real place and what does not, with the source of each: [maluri.md](../places/maluri.md).
Everything that is read from pictures says "by eye" there (heights are good to 1 or 2 m).

## Where it stands (26 December 2026): rests, because of issue 61

Nothing is half done. The code of the branch is `c89cb0d`: the whole `npm test` (1094 of 1094) and `npm run build` passed there. After it only documents changed
(this file, `maluri-routes.js`, `maluri-views.json`, the places notes). Works: all of "What is there", and the routes on foot (see "How it was checked").
Missing: "What is open at Maluri". The sources I still wanted to look at and the next step stand in
[maluri.md](../places/maluri.md#where-it-stands-26-december-2026-rests-because-of-issue-61). No dev server is running (port 5187 is free).
The picture sets are saved here as [maluri-views.json](maluri-views.json): copy it to `check-results/views.json` (that folder is ignored by git), build the game, and use
`look.mjs` as described under "How to look at it". Sets: `final` and `finalnight` (the whole place by day and by night), `door`, `more`, `house`, `house2`, `malls2`, `night2`.

## What is there

The MRT station **KG22** (Kajang Line, under Jalan Cheras) and the LRT station **AG13** (Ampang Line, raised), 150 m apart, with the way on foot
between them, and what both lead to.

- **Exits of KG22:** A (Jalan Cheras and Jalan Jejaka), A2 (the end of the passage to AEON), B (Jalan Cheras, Sunway Velocity side), D (the east side,
  Park and Ride). The old data had A in the wrong place and no real A2; C is the link, not a street exit. The four pavilions follow the buildings of
  the map and the photos: flat white roof, glass, slanted pale columns, black stone base, name beam, mosaic panels.
- **The ticket hall of KG22** to walk through (`tests/maluri-hall.test.js`): an outer hall in the north-north-west with the ways to A, A2 and B, the paid
  hall over the island platform, an outer hall in the south-south-east with the way to D, and a wing with an arm to Entrance C. Gates at 28 m
  either side; boards "Pintu A", "AEON", "Pintu B", "Pintu D", "Pintu C" and floor letters.
- **The walk between the lines** (`src/transit/walks/maluri.js`, `tests/maluri-walk.test.js`): up the long escalator in the **house of Entrance C**, a
  landing, the covered way over Jalan Cheras with the three bends of the map, a short walk, and a door in the north wall of the LRT hall. It stays
  behind the gates at both ends. All four trips (both platforms, both directions) are walked by the real guide in the tests, with the lesson, and the
  signs alone lead the right way (the tests of `walkTests`: gaps, seams, signs read from the way, who comes from the street).
- **The house of Entrance C** (`link.js`): the L of the map (61 m along Jalan Cheras), a dark windowless wall with a white foot, mosaic panels, a glass
  pavilion at the south end where the covered way leaves. Solid all round, so nobody walks into it. 1448 triangles, 474 on weak devices.
- **The covered way** has a blue roof, grey concrete sides and glass above, as in the photos; the real roof is arched, ours is flat.
- **AEON Maluri**, both wings (by a helper session, `aeon*.js`): the New Wing with its tower, X lattice and magenta name (glows at night), the Old Wing
  with its slots and doors, tactile paving and covered walkways from A, D and B.
- **Sunway Velocity Mall** (`velocity*.js`): the south wall, the orange drum with the dome and the name, the hotel tower, the covered footway, the covered
  escalator of 34 m and the bridge over Jalan Cheras with its name. A link in `shared/stations.js` holds the walls of the escalator.
- **SMK Yaacob Latiff** (`school*.js`): seven blocks, the mustard wall along Lorong Peel, fence, gate, guardhouse and flag.
- **Bus stops, parking, signs, yellow paving** (`street.js`, `entrances.js`).
- **AG13 keeps the look of the Ampang Line.** One addition: the beams of its ceiling stop at the door of the way to the MRT (`ceiling.js`, see below).

## How it is built

| File | What |
| --- | --- |
| `src/stations/maluri.js` | The file of the place: x 1640, z 3560, r 330. Looks (the MRT from `kajang.js`, the LRT from `ampang.js`), `walk` (the look of each leg), `far` and `near`. |
| `src/stations/maluri/plan.js` | The rooms of the MRT hall as numbers (the planner and the lesson use them too): rooms, wells, gates, exits, the link C. |
| `hall.js`, `boards.js`, `wrap.js` | The looks of the hall, the pictures of its boards (mosaic painter, "Pintu" boards), the skin of the pavilions. |
| `entrances.js`, `street.js` | The pavilions of A, A2, B, D, bus stops, parking, paving. |
| `link.js` | The house of Entrance C (the `up` leg of the walk) and the opening for the covered way. |
| `ceiling.js` | `aboveDoors()`: the ceiling of AG13 without beams over the door of the way on foot. |
| `aeon*.js`, `velocity*.js`, `school*.js` | The places around. `*-near.js` hold what is built only near (small things), `school-data.js` the numbers. |
| `src/transit/walks/maluri.js` | The walk: the bends and ends from the map (`BEND_1`, `BEND_2`, `END`), the signs, the 88° corner, `by: null`. |
| `shared/stations.js` (block `maluri`) | Exits, `hide` circles for the map buildings the file builds itself, `cut`, `drop` of the map's covered way, `style` of the malls, the link of the Velocity escalator. |
| `tests/maluri.test.js` | The house (outline, solid, opening, triangles), the exits against the map. |
| `tests/maluri-hall.test.js`, `tests/maluri-walk.test.js` | The hall of KG22 and the walk, as for Pasar Seni. `tests/maluri-known.js` registers the file for node. |

### The numbers of the walk

- The real escalator is about 47 m; ours is 29 m (the game adds 1.6 s for each metre up). The arm of the MRT hall is 20 m longer than the real one so that
  the top of the escalator is where the real top is. The covered way is as long as the real one (99 m).
- Gate rows stand at `28 / (1 + 6.827e-6)` m because the `tx, tz` of the stations have 5 digits (their length is 1.0000034, not 1): the edges of the
  parts of the walk and the gates meet to a millimetre only with that factor.
- The first bend of the map is 93°; it is built as a clean 88° corner, because with 93° the guide at the end of the landing shows the bridge as a way back.

## How to look at it

In the console of the game (port 5173 or 5180): jump to `KG22` / `AG13` with the recipes in the memory of the project; `?3d` for the city on a weak machine.
A **new station file is not seen by `npm run dev` until `touch src/stations/index.js`**.
Pictures: `node check-results/tools/stations/look.mjs "$PWD" <folder> 5187 high <set>` (after `npm run build`) with the sets of `check-results/views.json`;
`ways.mjs` takes a picture at every piece of the walk.
**Routes on foot:** [maluri-routes.js](maluri-routes.js) is a bot for the console (start the game, press Start, paste the file, `await maluriRoutes()`).
It walks the player from every exit to the doors of AEON and Sunway Velocity over the real ground and says `ok` or `FAIL` for each route. It takes about 30 s on the
Mac. Run it again after a change in `solids`, the ground, the city tiles or the escalator links (`links` in `shared/stations.js`).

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
5. **`tests/known.js` could list Maluri.** I use `tests/maluri-known.js` so that no shared test file changes.
6. **An exit must be named by a letter and a digit at most** (A2). The boards of the exits (`pintu…`) can say more than the name; the old data's "AEON" was not usable.
7. **The piers of the bridge to Sunway Velocity** are generic grey; the real ones are red-orange. A colour option for bridge piers (`style` in `shared/stations.js`) would do.
8. **The red base and the blue name sign "MALURI" of AG13** seen from the street are not in the Ampang look (`shell`); not built.
9. **`wrap.js` buries its ground band on slopes** (the helper's `Skin` follows the ground); the pavilions A and A2 could look newer (cream tiles, a mosaic wall).
10. **Found, not a fault: the "floating grey slab and thin dark line in the sky"** of some pictures. Rays through the pixels in the built game hit the buildings mesh of the
    tile, not a file of this place. The camera of those pictures (1840, 1.7, 3600) stood *inside the footprint of the AEON Old Wing*, a solid building of the map (its walls
    are in `solids`, so a player cannot get there). From underneath the roof is not drawn: one sees the sky, a box on the roof (the slab) and the long edge of
    the south-east wall (the line). From the roof, from the street and in the overview, the building is closed. No change needed. Take such pictures from outside the footprint.

## What is open at Maluri

- Inside AEON, Sunway Velocity and the house of Entrance C: nothing is built (the doors are to walk up to).
- The real inside of the covered way (blue steel frame, arched translucent roof, mesh above the parapet); ours is a box with a blue roof.
- Entrance B has no street way to AEON (Jalan Cheras lies between and the map has no crossing); the real way is the passage under it. The way from A to the
  apron of AEON is by eye.
- AEON Old Wing is 16 m high; the real one is 18 to 21 m (an entry `tall` `[1858.02, 3534.05, 3, 20]` and changes in `aeon-old.js` would do it).
- The public blue arched footbridge (79 m, to the Park and Ride) is not built. It is a different bridge from the covered way.
- The lift and the stairs beside the long escalator of the house of Entrance C are not built (`highway=steps` in the map).
- The names of the bus lines on the boards of the stops are not known.
- Not looked at in the game by the owner or on a real device; only in the hidden Chrome of the Mac.
