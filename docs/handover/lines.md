# Handover: the look of the Kelana Jaya Line (job 9c, B6)

Branch `lines-kelana-jaya`, session B6, 25 December 2026. It has `shared-code` in it (9d87df2), so the new rules of C are in, and `roof-light` (pull request 21, merged as `ee81f20`). Nothing here
was made with Blender. `docs/NEXT.md` and `docs/STATUS.md` are untouched.

## Done

Four files and the shared pieces, all in `src/stations/lines/`:

| File | For | What it has |
| --- | --- | --- |
| `kelanajaya.js` | the whole line (KJ1 to KJ24 and the stations below ground) | the older look: hall, platform, roof, rooms below ground |
| `kelanajaya-new.js` | `codes`: KJ25 to KJ37 (2016) | the newer look: hall, platform, roof. It goes before the line file |
| `kelanajaya-ampang.js` | `codes`: KJ9 | Ampang Park: peach and orange room, white columns with a brown foot |
| `parts.js` | no look (the game does not load it) | the shared pieces: gates, ticket machines, counters, maps, benches, bins, a roof piece (`shed`), and since round 2 of the lead (below) columns, a guide path, ceiling lamps, beams and a fan, a niche for the machines, diamonds in a platform floor |

`hall.js` has the small change of the lead for all halls: the back of a hanging sign is a quiet grey plate, not a black hole (`quiet()`).

**The older look (KJ1 to KJ24):**

- *Hall:* a floor of cream and slate-blue squares like a chess board (squares twice as large on weak devices), a light ceiling, walls with a blue
  band of louvres under the ceiling and blue frames round the doors. Flap gates with dark bodies and red wings between silver bars. At the end
  walls: a closed customer service cabin with a blue frame and a blue board (a flat window in the wall in halls on the ground), three silver
  ticket machines with red screens, one green card machine, a dark red band over them, a map on a black foot with a red head, a board with
  three steps, and three or four large posters.
- *Platform:* a grey floor with small yellow diamonds, the yellow line, a low wall with a green steel fence on it along the street, steel benches with blue legs, teal bins.
  Name boards are blue with white words (`signs`). The big walls round the stairs in the hall are cream (`inside.stairs`, `0xd6d2c6`).
- *Roof:* blue square posts, each with a rafter, a strut and a red rod, under a flat roof of ribs that rises towards the track, with a V over a
  platform between two tracks (the post is in the middle, two beside the stairs). The edge is in the colour of the line.
- *Below the ground (Kampung Baru, Dang Wangi):* grey walls, a dark floor, square white columns, platform doors with black frames and a red line.

**The newer look (KJ25 to KJ37):**

- *Hall:* a pale floor, a dark grey ceiling with round lamps in a grid (every 3 m), white walls with grey louvres, white and raspberry. Square white
  columns in a row along the middle (every 10 m) and a yellow guide path for blind people from the gates to the stairs. Slim steel flap gates
  with raspberry wings, glass at their sides and a black and white zebra crossing before them. A glass pavilion for customer service with a raspberry
  band, three grey kiosks with a green light and a red strip, in a niche with a dark back, a pale frame and a lamp over it, one card machine, a map in a
  frame on the wall, large posters on the other wall. The big walls round the stairs are pale (`inside.stairs`, `0xe6e8e9`).
- *Platform:* a light floor with grey diamonds (a paler one inside each), a white low wall with a glass fence, seats for everybody in steel, boards in raspberry.
- *Roof:* white round posts that fork like trees under a pale sheet that lets the light through (weak devices get an opaque one), with a raspberry edge.

## Photos used

Only looked at, in the browser, no download, nothing of them is in the game or in the repository. Wikimedia Commons, by category:

- Kelana Jaya (KJ24): concourse (4 pictures), fare gates, platform, exterior. Taman Jaya (KJ20): concourse (2), platform, stairs.
  Universiti, Asia Jaya, Taman Paramount, Taman Bahagia: outside and platform.
- Ampang Park (KJ9), Kampung Baru (KJ11), Dang Wangi (KJ12): concourse, platform, entrance, exit boards.
- SS15, SS18, Putra Heights, Wawasan: concourse, gates, machines, platform level. Lembah Subang, Ara Damansara, Glenmarie: the roofs from the
  train.

## Compared with the photos

Looked at in the game and in the photos from the same side (hall from the end wall, gates from the hall, platform along the track, roof from the street and from the platform), with the
pictures of the photos in mind, not beside each other in one window.

| Shape | Matches | Differs |
| --- | --- | --- |
| Older hall | the cream and slate floor, the blue band at the top of the walls, the silver machines with red screens and the green card machine, the dark red band over them, the white map board with the red head, the cabin with blue frame and board | the floor squares are straight, in the photos they are diagonal; Taman Jaya has terracotta stripes; the photos have blue steel columns in the hall (not built: columns need a place the file cannot know); the counter in the photos is open glass, ours is a cabin |
| Newer hall | white columns, the zebra crossing, the raspberry boards, the glass pavilion with its band, the grey kiosks, **since round 2:** the dark ceiling with round lamps, the yellow guiding stripes, the machines in a niche | 8 lanes (the game has 2 lanes and 3 posts); our guide path has to go round gates, machines and stairs, so it has corners where the photos show long straight lines |
| Older platform | blue posts and trusses with red rods, the green fence, the yellow strip, the blue boards, **since round 2:** small yellow diamonds in the floor | the roof sheets in the photos are corrugated and darker |
| Newer platform and roof | white posts and trusses, a glass fence, red boards, **since round 2:** posts that fork like trees, a roof that lets the light through, diamonds in the floor | the diamonds are fainter than in the photos (grey on pale grey); the roof is flat where the real one is curved; the posts are not solid (see "Needed", 2) |
| Roof from the street, newer | a white roof with a raspberry line over a concrete building | **not built:** the big steel canopy with curved wings over the station building (the building itself has no roof of this kind). The canopy over the *platforms* of Wawasan and Ara Damansara is built (round 3, `kelanajaya-wawasan.js`) |
| Below ground | the white or red columns, the black frames of the platform doors, the orange of Ampang Park | the hanging boards there are red (ours are blue like above the ground, there is one colour for both); the entrances are the usual ones; chevrons on the floor; the box with the strip map round a column |

## Numbers

Triangles more than the usual station (`tests/lines.test.js`, the weak devices in brackets; the limits are 5,000 and 1,500):

| Look at | More | More on weak devices |
| --- | --- | --- |
| `kelanajaya.js` at KJ36 | 2,074 | 220 |
| `kelanajaya.js` at KJ21 (island) | 1,854 | 294 |
| `kelanajaya.js` at KJ34 | 1,768 | −270 |
| `kelanajaya.js` at KJ4 (ground) | 1,730 | −64 |
| `kelanajaya.js` at KJ12 (below) | −268 | −268 |
| `kelanajaya-new.js` at KJ36 | 1,904 | −180 |
| `kelanajaya-new.js` at KJ34 | 1,884 | −404 |
| `kelanajaya-new.js` at KJ37 | 988 | −162 |
| `kelanajaya-ampang.js` at KJ9 | −268 | −268 |

These are the numbers after round 2 of the lead. Before it: older look KJ36 1,990 / 194, KJ21 1,802 / 268, KJ34 1,716 / −322, KJ4 1,662 / −132 (the diamonds cost
+52 to +84, +26 to +68 on weak devices); newer look KJ36 1,136 / 120, KJ34 1,054 / −334 (the lamps, columns, guide path and the trees of the roof cost about +770 to +830;
weak devices stay below the usual station). **The largest number is +2,074 triangles (older look at KJ36; limit 5,000), and +294 on weak devices (limit 1,500).**

The map of the line (37 stops) is 480 to 520 triangles in a hall, 70 to 100 on weak devices.

The roofs and buildings are not in these numbers (they are in `outer`): with the look the outside has 100 to 570 triangles *less* than the usual one (KJ20 568, KJ4 416, KJ33 352, KJ21 232, KJ31 100).

## Checked

- `npm test`: 458 pass, 0 fail; `npm run build` works (after round 2 of the lead, on this branch).
- `tests/linesparts.test.js`: 28 tests (round 2 added 11, see its section), also for the roof, the depth of counters, the maps and the adverts. `tests/lines.test.js` tries each file at one station of each
  kind (the line file at KJ4, KJ9, KJ10, KJ12, KJ13, KJ18, KJ21, KJ34, KJ36, KJ37; the newer file at KJ34, KJ36, KJ37): people get in and out by
  every exit, nothing stands that they walk through.
- In the game (the dev server, `?3d`, a free camera): hall, gates, platform and the roof from the street at KJ20 (two platforms) and KJ21
  (island), at KJ33 (newer), the hall and the platform of KJ4 (ground), the platforms of KJ9 and KJ12 (below ground). By night: hall of KJ20,
  hall and platform of KJ33, KJ4 from the street. On the level "lowest": hall and platform of KJ20. Round 2: see its section.

## Not checked

- `npm run check:devices`: **not measured** (the lead does it). Triangles are counted above, the time is not.
- Phones and old devices, other browsers than Chrome, the lesson inside the new halls. The look was not walked by a person, only by the tests.
- KJ25 to KJ37 other than KJ33; KJ1 to KJ24 other than KJ4, KJ20, KJ21; Kampung Baru by eye (it has the same colours as Dang Wangi).

## Needed from the shared code

1. **`t.roofs` in `shell.roof`:** a list `{ from, to, posts }` like `roofs()` in `stations.js`. Now the roof piece guesses the stretches from
   `t.posts` (posts less than 15 m apart belong together, plus 2 m at each end).
2. **Posts of a roof are not solid** (the usual ones neither): people walk through them. A `t.wall` for each post would do it, but the arrow
   along the platform must then keep clear of them, as it does for `stands`.
3. **A colour for the boards below the ground** apart from the one above it (`signs.back`): the older stations below the ground have red hanging boards and blue ones above.
4. **The depth of the places at the end walls:** they are 2.4 m above the ground and 1.2 m on it (`endsOf` in `turns.js`). `ends` now picks the
   kind of counter that fits, down to a flat `window` of 0.85 m. A hall on the ground could have a deeper place at its widest wall, if C wants a cabin there.
5. **Interchanges for the map of the line:** `t.s` only knows the stops of its own station. Masjid Jamek, KL Sentral and Pasar Seni of the
   Kelana Jaya Line are stations of their own with one code each, so the map cannot mark them as places where one changes. It marks a stop
   when its station has more than one code or line. A list of the other stations of the hub (`network.hubs.get(st.hub)`) in `t.s` would do it.
6. **Entrances of stations below ground** for a whole line without knowing the names (`entrances.all.build`) are not used by this look yet; a small
   helper for a flat roof on glass would save every line from drawing its own.
7. The dev server does not see a *new* file in `src/stations/lines/` until it restarts or `src/stations/index.js` is touched (Vite keeps the list
   of the glob). Written in the README of the folder.
8. **`parts.js` now imports from `src/transit/turns.js` (C's file):** `gatesOf`, `RAIL`, `MACHINES`, `THICK`, `HALF`, `LANE`, for `guide()` and `blocks()`
   (the boxes of gates, machines and stairs that a column or a guide path must keep away from). If C moves the lanes or the machines, both follow, and the
   test "the guide at real stations" tells when it is wrong. One export in `turns.js` that gives "the blocks of a hall" would make `blocks()` unnecessary.
9. **The tree posts of a roof are not solid, like the old posts (2):** a person can stand inside a fork. The same `t.wall` for each post would do it.
10. **Dark ceilings:** a colour darker than about `0x6a7077` is nearly black on the level "lowest" (the hall lamps do not light it). The new look uses `0x7b8289`. A
    `ceilLit` for halls, as the trains have, would let a file say how much of its colour it wants to see.

## Not built, ideas

- The curved white canopy goes on over the tracks in the real Wawasan and Ara Damansara, with a strip of light along the crown and curved white columns that lean from the edge of the platform; ours covers the platforms only (round 3). Diagonal squares, the open glass counter, a
  second look for Kelana Jaya itself (KJ24 has a bigger map board).
- Red hanging boards below ground (needs 3 above).

## Second round (after the first look of the lead)

The lead looked at the pieces at KJ21, KJ31, KJ4 and found four things. All four are mended in `parts.js`:

1. **The counter never appeared.** The first push asked for a place deeper than 2.4 m, and real places are exactly 2.4 m. That was mended in
   `af7c288` (a counter now needs its own depth plus 0.1 m: `room(kind)`, 2.2 m for a booth, 1.95 m for a desk); the test said nothing because
   it gave a deeper place. New test `at real stations, in the real places, the counter is built`: KJ20, KJ21, KJ31, KJ33 and KG05, with each
   kind and with both looks. With the old condition (`deep > 2.4`) the test fails.
2. **Halls on the ground (KJ4, AG12) had no office.** New kind `window`: a window in a panel of the wall, a shelf, a coloured band with the
   board, a lamp. It is 0.85 m deep, 2.4 m wide. `ends` takes the kind the file asks for if the place is deep enough and else the next
   flatter one (`booth`, `desk`, `window`), so the two looks need no change. Tried at KJ4 by day and by night: office window, three machines,
   card machine and map in the 8.5 m of the wall, and nothing sticks out of the 1.2 m.
3. **The map was nearly empty.** The line is drawn in rows that run to and fro, as many as make the dots largest: 37 stops on a standing map
   are 7 rows of 5 or 6. The line is 6.3 cm thick (it was 2.4 cm), the dots 10 cm (they were 2.8 cm) with a dark ring, the station of the hall
   has a golden halo, a bigger dot and a coloured centre. Weak devices get square dots, every second one. `mapFace(kind, look)` gives the size of
   the face, and a `board` of the file fills the whole of it, so a real picture has the room; `w` and `h` make a map larger. The `stand` is
   1.1 × 1.95 m now, the `wall` 1.5 × 0.95 m, the `strip` 3 × 0.42 m (they were 0.95 × 1.95, 1.1 × 0.72, 2.6 × 0.3).
4. **The adverts stood in a row of nine, the first one twice.** Now they are 1.05 × 2.1 m, four in a place at the most (two on weak devices),
   1.2 m or more between them and spread over the free part of the wall; each place begins with another poster (0, 4, 2, 6 of the eight).

`npm test`: 445 pass, 0 fail. `npm run build` works. `check:devices` is still not measured.

Seen in the game, 3 to 6 m from the pieces: KJ4 hall by day and by night; KJ21 and KJ33 halls, both end walls, by day.
Not seen: the maps and posters on weak devices (the tests count them), other stations with a map of 37 stops than the Kelana Jaya Line.

## Round 2 of the lead: "keep tuning" (25 December 2026)

The lead's rules were in shared notes of the sessions (not in git). `origin/roof-light` (pull request 21) is merged (`ee81f20`); the halls and platforms were looked at
again by day at eye height: the colours chosen against the old blue tint needed no change. The sheet with before and after (KJ33 hall and niche,
KJ31 platform twice, the two train faces) is not in git.

**A. New shared pieces in `parts.js`** (other sessions merge this branch once; each has a test at real stations: old and new Kelana Jaya, MRT, monorail, one on the ground):

| Piece | What it does | Cost (triangles) |
| --- | --- | --- |
| `guide(look)` | the yellow path for blind people from every gate to every stairs. A router (Hanan grid, Dijkstra, a penalty for turns) keeps 0.3 m from gates, machines, stairs, columns and stands. Strips with ribs, round dots where it turns and ends (`pattern: 'plain'` is a flat strip) | about 300 (44 on weak devices) |
| `columns(look)` | `round`, `square` or `tulip` columns in a row with a foot, a band, a plate (`'name'` for the name of the station); 1.3 m is left to pass; each column has a `stand` | with the others below |
| `together(...)` | joins several pieces for `inside.more` (a look has only one `more`) | none |
| `fan(t, x, z, look)`, `beams(look)` | the fan of B2 and the ceiling of B4 (sheets between beams with lamps, follows `clear()`) | with the others below |
| `lamps(look)`, `free(room)` | a ceiling with round lamps (square ones, every second, on weak devices); `free` gives the ceiling rectangles that are not over a hole | 558 in a hall of 42 × 18 m (82 on weak devices) |
| `ends()` option `niche` | the three machines in a niche (dark back, pale frame, a lamp over it); two fins as `stand`s. **Not there any more** since 26 December 2026: the machines stand before the gates now, see [ticket-machines.md](ticket-machines.md) | +30 to +160 |
| `diamonds(look)` | diamonds in the floor of a platform (an island has two rows, a kerbside platform one) | 124 to 168 (42 to 62 on weak devices) |
| `roof()` options `tree`, `glass`, `bars`, `lit` | posts that fork like trees; a sheet that lets the light through, with flat bars under it | a kerbside roof 918 (636 without trees, 440 on weak devices), an island roof 1,180 (924, 644) |

Columns, guide path, beams and fans together at the real stations, more than the usual station: KJ21 +948, KJ33 +1,300, KG05 +1,230, PY05 +856, MR3 +1,214,
KJ4 +800, AG12 +812 (limit 5,000; on weak devices each is below +1,500, the test checks both).

**B. My own stations:** the new halls (KJ25 to KJ37) have the dark ceiling with round lamps (`0x7b8289`: darker is black on "lowest"), square white columns, the guide path, the
machines in a niche and pale stair walls (`0xe6e8e9`); the older halls have cream stair walls (`0xd6d2c6`). The new platforms have diamonds, posts that fork like trees and
a roof that lets the light through; the older platforms have small yellow diamonds. The curved white canopy of Wawasan and Ara Damansara was built later, in round 3 below.

**C. The trains** (branch `trains`, pull request 14, commit `a563b9e`; see `docs/handover/trains.md`, "Round 3"): the purple stripe along the roof edge of KLIA Transit, and the
number above the window of Kelana Jaya as printed bars with a red lamp in each corner (the photos show no black box). Not built there: the red sides of the Monorail, the blue S of Ampang.

**Tests:** `tests/linesparts.test.js` has 28 tests (11 new): the guide at 7 real stations (every stairs is reached, every gate has a path, the paths start at the lane exits, right angles,
inside the hall, no strip over a stand, gate, machine or stairs, flat above the floor), patterns and weak devices; columns (three kinds in 7 halls, 1.3 m left, no loose
geometry inside a stop); tulip columns; fan and beams; a budget test for all four pieces together; lamps and `free`; the niche; diamonds on two kinds of platforms; tree posts and the glass roof;
the roof budget at KJ31, KJ33 and KJ36. `npm test`: 458 pass, 0 fail. `npm run build` works.

**Looked at** (Chrome pane, dev server, `?3d`, from 3 to 6 m): KJ33 hall by day and at 21:00 (columns, guide with ribs and dots, lamps, niche, counter, map); KJ33 and KJ31 platforms by day;
KJ21 hall and platform by day (older look: the colours are right after roof-light, the yellow diamonds are small but seen); on "lowest": KJ33 hall (flat strips, square lamps) and KJ31 platform
(opaque roof, plain posts).
**Not looked at:** the pieces in the game at KJ4, KG05, PY05, MR3 and AG12 (Node tests only); a night view of the platforms; the diamonds from 3 m on "lowest"; phones; a person
walking the guide path in the lesson (the lesson does not use it yet). `npm run check:devices` was not run (the lead does it).

## Round 3 of the lead (25 December 2026, afternoon)

The owner lifted the limits on tokens and time per point; the lead asked for the small faults first (pushed as `cd91910`), then the open points. The photos are
only looked at, nothing is copied.

- **Faces in one plane (the lead's `flicker.mjs`):** the door headers of the older halls have no underside any more (`'zZ'`, the frame under them covers it); the two posts
  of the back of a plank bench stand inside the back (1 to 3 cm from its faces); the roof posts of a kerbside platform stand 3 cm further in, so that none of their faces
  lies in the plane of the fence at the back. The tool finds none of these any more. What it still finds at the KJ stations is in the shared code (walls of the stairs,
  corners of the halls, rods of the boards, the escalator against the stair wall) and was left to the lead. The rule is one line in `src/stations/lines/README.md`.
- **Name boards:** `stands()` draws the name of the station on the wall in every fourth place of a platform with a wall (not on an island), 3.4 m wide, 1.2 m up. A place
  lies between two posts by construction (`standsOn()` keeps 0.4 m from every post), so no post hides a letter. The older and newer Kelana Jaya looks had no name board
  on the back wall at all: the usual one is only drawn when a look has no `stands`. Every other look that uses `stands()` gets the boards too. KJ15 and KJ17 in the lead's
  pictures were not in this state (grey posts and a louvre wall at KJ15, a blue column in the middle at KJ17): neither exists in my build of the older look (kerbside posts stand
  at the wall only, a post in the middle comes only on an island), so they come from the joined state; tell me if it is still there after joining.
- **The black and white rectangles before the gates** of the newer halls were my `stripes` of `gates()`: removed from the newer look (the option stays in the piece).
- **Blue square columns in the older halls** (`inside.more` of `kelanajaya.js`: `columns({ kind: 'square', color: BLUE, foot: 0x6b7278, wide: 0.6, every: 10 })`), as in the photos of the
  halls of Abdullah Hukum, Taman Jaya and Bangsar. They stand only where 1.3 m stay free round them, so some halls get none (KJ21, KJ34 hardly change) and some one or two:
  KJ18 +1,560 triangles (7,366; weak devices 5,576), KJ4 +1,316 (5,864; 4,058). Looked at in the game at KJ18 (by day).
- **The curved canopy (`arch: true` of `roof()`, `kelanajaya-wawasan.js` for KJ26 and KJ33):** the roof is an arc of seven points (five on weak devices): over an island a
  barrel vault with its crown in the middle (2.2 m above its feet), over a kerbside platform a half vault that springs at the wall and has its crown above the edge to the
  track (2.4 m rise). The sheet is the same pale see-through sheet, the bars under it follow the arc, the posts are the white tree posts of the newer look. KJ26 and KJ33 left
  the `codes` of `kelanajaya-new.js` and have this file (it is the newer look with another roof). Cost: KJ33 8,810 / 6,490 on weak devices (usually 6,940), KJ26 6,838 / 4,820
  (usually 5,002); the flat roof of KJ34 costs 8,734 / 6,478. Test in `tests/linesparts.test.js` (29): the canopy rises more than 1.2 m above the flat roof at both stations, fits
  the budget, weak devices get less, the other newer stations keep the flat roof. Looked at in the game (KJ33 platform, KJ26 island, by day; KJ33 on "lowest": an opaque curved sheet).
  **Not built:** the vault over the tracks, the strip of light along the crown, the leaning curved columns (the real ones branch near the top and lean in), a wavy edge along u.
  **Not looked at:** at night, from the street, on a phone.

**After the first read of a fresh reader (25 December 2026, 15:00):**

- **Posts in the air (done):** where a stair of a raised station comes up through a side platform (u about ±8.9 at KJ1, 2, 6, 7, 16, 18, 20, 22, 23, 25, 32, 33, 34, 37), the kerbside post of the shed roof (`post()` and `fork()` in `roof()`) now starts at the height of the step there (`FLOOR + (u1 - u) / (u1 - u0) * (hall.y - FLOOR)`, the same formula as the stairs in `stations.js`) instead of at the platform floor. At KJ16 and KJ34 the lowest corner of a post is now at -2.35, before at the platform floor (1.05). Same triangles. Not looked at in the game (no time before 15:00).
- **`guidePaths` in pieces (done):** it is a generator now (`function*`) and yields after every gate; its value is the result, `guide()` calls it with `yield*`, the test runs it to the end (`finish()`) and a new test checks that it yields. It still runs with `plain` too (it only gets short per piece).
- **Solid posts, open:** the posts of the roofs (`post()`, `fork()`) still have no wall for people, also in the middle of islands. Not done: the lead's own try at the usual roof broke two tests (a post 3.2 m before a stair at KJ31, the camera jumping 1 m beside a stair), and the ten minutes were not there. How: a wall like `t.wall()` in `klia.js`, the width of the post, `FLOOR` to `FLOOR + 1.2` (the camera flies at 1.55 m, so higher walls would push it), no post within 4 m of the foot or head of a stair, 0.7 m of room to benches; the tests that walk in and out with the guide must stay green.
