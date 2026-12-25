# Handover: Dang Wangi (KJ12) with Bukit Nanas (MR8) (26 December 2026)

Branch `place-dang-wangi`, no pull request yet (the lead decides). It is built on `main` of 26 December 2026 (cb207ef) and has nothing else in it.
What matches the real place and what does not: [dangwangi.md](../places/dangwangi.md). Every source and date is there.

## Status: rests, because of issue 61 (26 December 2026)

Everybody works on the inside of the MRT station Bukit Bintang first ([issue 61](https://github.com/umunero/klang-valley-3d/issues/61)); this place rests as it is pushed.
There is no issue of its own for this place, so this page is the note. Branch `place-dang-wangi`, last code commit `02b41ab`; this page is committed right after it. No pull request.

- **Works:** everything under "Done" below. **No test is red.** After the last code change `npm test` passed 1088 of 1088 and `npm run build` passed (both through `queue.sh tests`);
  `all.mjs` names only the known false alarms at KJ12 and MR8. Nothing was run after that: only notes changed since.
- **Missing:** see "Seen, not built" and "Still a guess" below, and the sources at the end of [dangwangi.md](../places/dangwangi.md) ("Where to go on").
- **Next step:** (1) merge `main` into the branch and run `npm test` and `npm run build` through the queue; (2) look at the name on Menara Bangkok Bank (32 m up, a guess) from the street,
  the stair of exit C and the platforms; (3) then the open sides of the footbridge and the walkway, and the escalator house of exit A; (4) then the pull request, if the lead says so.
- **When it is merged with `place-maluri`:** `tests/passages.test.js` and `src/transit/passage.js` clash. Take my `tests/passages.test.js` (it counts no places, so it fits any number) and keep both lines in
  `PLACES`. Their new option `by` in `src/transit/walks/plan.js` solves the same clash on a narrow island platform as my `mend()` in `src/transit/walks/dangwangi.js`: after the merge look at the signs beside
  the escalators of KJ12 once, and take `mend()` out if `by` does the job.
- **To look at it:** `npx vite --mode still --port <your port> --strictPort`, open `/?3d`, click "KLCC" and then "Start walking", and put the player with `game.player.place(x, y, z, heading)`; places:
  exit A of KJ12 (-1021.5, 192.5), exit B (-1096.65, 112.83), the foot of the west stair of Bukit Nanas (-783.2, 169.1), the foot of the stair of exit C (-717.6, 219.9), the porch of KL Tower (-865.6, 578.2).
  Mode "still" does not reload by itself. A camera in a station: `x = st.x + u * st.tx - v * st.tz`, `z = st.z + u * st.tz + v * st.tx`, `y = st.y + height` (`st.y` is the height of the rails).

## Done

- **Dang Wangi (KJ12), below Jalan Ampang.** Exit A on Jalan Ampang at the foot of the footbridge, exit B on the west side towards Jalan Raja Abdullah (both from
  OpenStreetMap, `SITES` in `shared/stations.js`; the map's old second exit was the foot of the Bukit Nanas stair, 300 m away, and is gone).
  - `src/stations/dangwangi.js`: the street. Glass entrances A and B, pillars with the letters, yellow paving, two bus stops "LRT Dang Wangi", two signposts, and the
    building site of Centrix (blue hoarding on three sides, a netted block of 50 m with a dark band at each floor, its name board).
  - `src/stations/dangwangi/plan.js` and `hall.js`: the ticket hall over the island platform (beige walls, pale floor, dark slat ceiling, grey flap gates), a gate row at each end,
    an arm to each exit. The hall is made up (size, gates, booth not known); only the two exits are real.
  - `src/stations/dangwangi/link.js`: the looks of the way to the monorail, piece by piece (beige below ground, white glazed tube with teal roof above).
- **Bukit Nanas (MR8), raised, KL Monorail.** The look is that of the line (`lines/monorail-teal.js`). `src/stations/bukitnanas.js` adds: the bus stop "Stesen Monorel
  Bukit Nanas", the signposts, the door to the covered bridge to Berjaya Central Park, the names on Menara Bangkok Bank and on the Renaissance hotel (on the outlines of the map).
  Exit C only (OpenStreetMap place); exit A is the long stair of the walk; exit B is not built (it would shut the way to the stair of the second platform).
- **The way on foot between the stations, both directions** (`src/transit/walks/dangwangi.js`, joined in `PLACES` in `passage.js`). 19 pieces, 410 m from the passage
  in the LRT hall to the door of the monorail hall, outside the gates of both: passage, long escalators (34 m, 21 m up), glazed forecourt, stairs on columns up to the
  footbridge over Jalan Ampang (8 m over the road), covered walkway of 215 m with a short flight of steps, the long stair into Bukit Nanas (15.6 m, 9.7 m up), gates, door.
  The guide, the lesson and the signs-alone walkers all use it (tests below).
- **The way to KL Tower** (`src/stations/bukitnanas/way.js`): 10 brown signposts from the foot of the stair of exit C to the foot of the stairs of the tower, 1,006 m, from the
  walking network of OpenStreetMap (footway, cycleway, steps, Jalan Puncak). Each post says how far to KL Tower and how far back to Bukit Nanas. Weak devices keep 4 posts
  (`MAIN`). Walked once in the game from the stair foot to the porch by a script: nothing stopped it. The old trail through the Forest Eco Park is closed (OpenStreetMap, August 2025),
  so the way does not use it.
- **The circle of the Bukit Nanas file is not at the station:** `x -740, z 400, r 360`, between the station and the tower, so that the posts all along the way are inside the
  circle and are built when somebody walks there (`Streets.update`). The walls of the file are the posts only; the station itself is built by the look of the line.
- **Tests** (all in `npm test`): `tests/dangwangi-walk.test.js` (the shared `walkTests` for both directions, and 4 of its own: the gates, the places of the map, the cover over the real ground, what the guide says at the gates),
  `tests/dangwangi-streets.test.js` (1, new, see below); `tests/stations.test.js` holds my files to its limits for triangles with no change (both files are found by the glob; `tests/known.js` knows them for the walk tests).
  On 26 December, after the last change: `npm test` 1088 of 1088, `npm run build` passes, `all.mjs` has nothing at KJ12 and MR8 but what is listed below. Triangles (full / weak devices): Bukit Nanas far 158 / 40, near 822 / 338; Dang Wangi far 468 / 120, near 498 / 250.

## How it was checked, and what was not

- Looked at in the game (the browser pane of the app, port 5188), by day on `high`, and at night, and on `lowest` (simple city): exit A and exit B of KJ12 from the street, the Centrix site, the platform of KJ12,
  the concourse and both platforms of MR8, the arm to exit B of KJ12, exit C and its stair, the bus stop, all ten signposts, the Renaissance sign, the way to KL Tower from the stair to the tower stairs, every piece of the walk from inside.
  The whole walk was also walked by script after the last change (LRT passage to the door of the monorail hall and back, no stuck).
- Station checks (`all.mjs`, 26 December): nothing new at KJ12 and MR8 except what is under "Known false alarms" below.
- **Not looked at:** the walk at night from inside (below ground there is no sky; the lit tubes were seen from outside), anything on a phone or on a weak device in the real world (the rules say not to
  ask the owner; `check:devices` was not run), the real signs on the two towers (no photograph was checked).

## Known false alarms of the station checks at KJ12 and MR8

- `loose` names two large pieces of `8d959a` at KJ12: the steel frames of the glass entrances A and B (`crystal()`), in a world without ground. KG18A, KG17 and PY23 have the same.
- `walking` names the glass planes at the ends of the arms (`9aa1a6`) and the board posts at the exits (`17181a`): the same as at KG16, KG15, KT1 and others. Posts of the usual roof (`b4bbc0`): known.
- `signs`: the bands of the monorail look (`7dba00`), at MR8 as at MR4 and MR6.
- `flicker` at MR8, three spots of 0.1 to 0.3 m² on the outside of the gates room of the walk, where the gate row ends: `rooms.js:76` draws `gates` and `sides` from `-leg.half` to
  `leg.half`, so the end faces lie in the planes of the walls. It is high above the street and small. A fix of 1 cm in `rooms.js` (row from `-half + 0.01` to `half - 0.01`) is C's;
  the lanes in `plan.js` use the same `half`, so look at `tests/walks.js` after it.
  The same pair at the hall of KJ12 (6 m²) was mine: the closed sides in `dangwangi/hall.js` now stop 1 cm short of the walls. KG15, KG16 and KG17 have the same in their halls.

## Small additions to shared files

- `shared/stations.js`: two blocks, `dangwangi` and `bukitnanas`, right after `klcc` (exits, `drop`, `cut` and `hide` of map pieces that lie in the way; reasons in the comments).
- `src/stations/parts.js`: option `tail` of `crystal()` (where the white wall behind the stairs stands, 4.5 as before), for the short entrance A that stands 3 m in front of the stair of the footbridge.
- `src/transit/passage.js`: my line in `PLACES`. `tests/known.js`: the two files.
- **Tests that are shared (please look at them when you merge):**
  - `tests/closed.js`, `intruders()`: `between()` skips starting points that lie inside another piece of the way (on the inside of a bend the ring around one piece lies in the next one).
  - `tests/walks.js`, `off()`: `u` is kept on short platforms (a monorail platform is shorter than the 30 m the shared tests start at).
  - `tests/passages.test.js`: it said `[1, 2, 3, 4]` and `4`, the number of places with a walk, so each new place broke it. It now asks for one more way at each step, at least 4, and as many as the final map.
  - `tests/lines.test.js`: Bukit Nanas is a new kind of station for the monorail look (`high 2 with a walk`).

## Needed from the shared code

Nothing blocks this place. What would make the next one easier (found while building; each has a workaround in my files):

- **`tests/place.js` has no street walls:** `Streets` far and near walls of a station file are not in the test world, so no walk test sees them. The hoarding of the Centrix site stood across the head of the
  long escalators and nobody could get off them, and all tests passed. `tests/dangwangi-streets.test.js` builds the files of my two places with a fake builder and walks the middle line of the way against their walls.
  Every place with a file and a walk could use the same check; it belongs in `tests/place.js`.
- **No test keeps the way to KL Tower walkable.** It is signposts along streets of the map; the guide does not lead along streets (only to the exit), the lesson stops at the exit.
- `outline()` of the walk rooms is not mitred at sharp bends, and its skip rule (`floor > g + HEAD`) lets walkers go under floors on a slope. `link.js` has its own `skirt()` for the stairs on columns.
- `passed()` and `aside()`: a corner of more than 90 degrees makes the arrow "point ahead". The check for `corners` merges gradual bends: a bend has to be one corner with a sign, or the bends 6 m apart or more.
- The signs-alone walker turns at once at a left or right arrow in an open hall: the sign has to stand at the corner, not before it.
- `gateRow`: the middle post for an odd count with `half` 1.6. Wide stairs (half above 1.8) get a handrail in the middle; on narrow stairs the nose of the escalator is 0.3 m from the lane of the planner, so `half` has to be 1.7 or more.
- The planner and `aside()` put boxes round exit doors that cut off points at the foot of a stair: exit B of MR8 was dropped for that reason.
- The lesson's `'far'` and `'before'` need 12 m or more from a gate row.
- `plan.js` puts platform signs at 30 m from the middle, also on platforms shorter than that (a monorail platform is 54 m long), and `near`/`by` clash with an island of 8.7 m (the LRT). `walks/dangwangi.js` mends this in `mend()` and with `near: 10`.
- `enterHall()` throws for a plan without the goal `'both'`, and `hall.enter()` for a raised station without a hall plan (MR8): the console cannot jump into its hall, one has to walk up the stair.
- A walker that starts at the coordinate of exit C in `SITES` stands under the stair: its foot is at (-717.6, 219.9).
- The platform railing of KL Tower closes the service road of the map: the only way in is the stairs at (-862.6, 587.8).

## Still a guess

- The size, the gates and the booth of the Dang Wangi hall; the way the arms to the exits run.
- The height of the Centrix netting (50 m) and where the hoarding runs; the real route of the footways round the site. The 47 storeys of the listings are not used.
- The place and height of the names on Menara Bangkok Bank (32 m, west face) and on the Renaissance hotel (30 m, south face): no photograph of the real signs was checked.
- The place of the door to the Berjaya bridge (`u 17.5`), the corners of the bridge (3 to 7 m from the real kerb), the lean of the landing (11.5 degrees).
- The brown of the signposts (the colour for places to visit) and their wording.
- The last 17 m to the stairs of the tower (the map's footway loops 200 m round).

## Seen, not built

- The open sides of the footbridge and of the covered walkway (here they are closed tubes with a band of windows); the stairs on columns are open below in life, here a dark closed undercroft.
- The covered steel bridge over the river channel at exit B of KJ12; the escalator house of exit A with its driveway; the brick forecourt, the bus shelter and the guard booth of the Forest Eco Park gate half way along the walkway.
- Exit B of MR8; the taxi lay-by at (-732, 198); the free shuttle bus of KL Tower; the finished Centrix.

## Blender

**Nothing in this place comes from Blender.** Shapes that could be made with the tool later: the curved roof over the long stair of Bukit Nanas (clear teal panels on steel posts) and the curved roof over the escalator at
the far end of the footbridge. Both are straight boxes now. Stairs, walls, halls, streets and signs stay in code. Needed from the shared code for Blender: nothing.

## Open, in order

1. The Bangkok Bank sign at 32 m: look at it from the street, the stair of exit C and the platforms.
2. A picture of the real signs on the two towers, and of the real way to the tower door, if the owner has one (the places document lists what is not known).
3. The guide along streets (a way that leads along a footway, not only to an exit): then the signposts to KL Tower can become a lesson.
4. The open sides of the footbridge and the walkway, and the escalator house of exit A, as a model.
