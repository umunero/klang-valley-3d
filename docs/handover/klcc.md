# KLCC (KJ10) hand-over

Branch `claude/place-klcc-e5a298` (pull request 6, stays as it is) and, on top of it and of `shared-code`, branch `klcc-platform`
(the platform, third round of 25 December 2026). What matches and what differs, with sources and dates, is in
[docs/places/klcc.md](../places/klcc.md). Order of merging: `bukit-bintang-looks`, then `shared-code`, then pull request 6, then
`klcc-platform`.

## Third round: the platform (branch `klcc-platform`)
- The shared keys: `escalator: 0x1c9aa0` (teal sides), `room.column` (square, 1.1 x 0.9 m, teal, a steel-grey foot), `room.screens`
  (silver frames, teal header, silver strip, printed panels from our boards `adTeal`, `adPurple`, `adGreen`). Our own columns are out of
  `room.build`; the signs hang between the shared ones.
- In `room.build`: black bars in the floor (rows along the platform, 2 or 4 by level), the tall white panel with red circles on both
  faces of every column (board `safety`), the sign "KJ1 Gombak / KJ37 Putra Heights" at u = -26 and 26, and pale strips under the dark
  slats of the ceiling over the doors (see "Needed", number 6).
- Black benches (`seat`), flat pale ceiling (no `room.ceiling`, so the shared flat panel).
- Trap: the shared columns stand in equal steps from `-long` to `long`, not every 9 m. Boards for the platform have to be placed with
  `columns()` from `klcc.js`. A test (`tests/klcc.test.js`) finds the columns by their walls and compares.
- Trap: the platform is curved (`p.a(u)`, `p.b(u)` change by 1 m over its length). A strip or a sign made from the two ends of the platform
  lies wrong in the middle; cut it in pieces like the shared code does (6 m).
- Checked in the game by day and night on "high", "medium", "lowest" against the Commons photo of 31 October 2021 and V1 (2022). Not
  checked: a phone, an old device, `check:devices`. `npm test` 375 pass. `npm run build` works.

## Done in the second round
- **Avenue K lies on the right.** Who comes up from the platform looks west: both rows of gates are straight ahead, Suria KLCC to
  the left (south), Avenue K to the right (north). Behind the gates is one free hall, with the ticket machines opposite the Suria
  gates, the mouth of the tunnel at its south end and the Avenue K entrance (cream wall, glass doors, magenta neon, CU shop) at its
  north end. (Walking videos of 2022 and 2026, the page of the operator.)
- **Tunnel to Suria KLCC: 93 m** from the gates to the foot of the stairs (the map says 88.6 m; was 121 m), then 73 m straight south
  to the glass doors. Both stairs meet at one landing. Exit A starts at u = -79: the walls of the street stairs reach 6 m down.
- **Mouth of the tunnel:** a yellow frame with the real exit sign hanging in it.
- **Suria KLCC, Ampang side:** the dark canopy over the covered drive (`src/stations/klcc/entrance.js`), with its stainless columns,
  the recessed portal with the glass doors and the plate, the big LED screen, and the name with the purple wheel on the roof edge. The
  white sail of the 2008 photo does not stand any more: Street View of November 2018, July 2019 and June 2024 shows this canopy.
  The map roof is left out in `shared/stations.js` (`hide`), the file draws its own. `wheel()` and `write()` come from
  `src/landmarks/suria.js` now.
- **Petronas Towers from close by:** looked at, no changes (outline, setbacks, sky bridge and pinnacle heights agree).
- **People can walk to the very end of the tunnel.** Before, they stopped 5 m before the door (see "Needed", number 1).
- Tests: `tests/klcc.test.js` has 10. `npm test` 180 pass. `npm run build` works.

## Guesses
- Size of the halls and the number of gates: no floor plan found; distances are by eye from the videos (about 5 m).
- Heights of the canopy (underside 8.6 m), of the screen and of the wheel: by eye, good to 1 to 2 m. Places of the six columns: by eye.
- The pictures on the big screen are made up.

## Shapes from Blender
None. Everything at KLCC is made in code with `Build`. The owner allowed Blender on 25 December 2026 (the shared tool in `models/`, which
this branch has through `main`), but nothing here needed it: the canopy of Suria KLCC is flat panels and round columns, the wheel and the
letters are quads and bars, and the Petronas Towers matched the photos. Nothing was built again because of Blender.

Shapes that may become Blender models later (curved, folded or rounded). What it is, its size, where the measure comes from:
- KL Convention Centre, the leaf roofs (8 + 6 leaves, `src/landmarks/convention.js`): wings of about 142 m and 108 m along their
  fronts, corners from OpenStreetMap, shapes from photos (P5). In code today. Not compared with photos in detail: compare first.
- Avenue K, the canopy over the entrance: curved, size and shape not known exactly (P2, P5): look it up first.

## Not built
- **Lifts.** Known: one in the paid area down to the platform, one in the free area beside Avenue K, hydraulic ones towards the atrium of
  Avenue K. Places in our hall: not known. The game has no lifts in halls.
- The sponsor wraps with logos on the platform columns and the sign over the platform stairs (see the notes of the platform).
- The purple directory post at the north-east corner of Suria KLCC; the shops beside its portal (the generic city draws them).
- Made-up shops at the foot of the towers (for example "Satay" on Menara Maxis): from the generic city (`src/world/buildings.js`,
  `shopart.js`), not from KLCC files. The owner has to decide.

## Needed from the shared code (`src/transit/`)
1. The circle of a station `s.r` (`src/transit/stations.js`, made at lines 63 to 100) should cover all rooms of the hall plan.
   `src/stations/hall.js` raises it for now, in `build()`, so that KLCC works.
2. (Done with the keys `column`, `screens`, `escalator`.) Still open: a key for the colour of the ceiling over the doors (`room.edge`),
   and the list of column places given to `room.build`.
3. Lifts in halls.
4. **Done with issue 35, see [doors.md](doors.md).** An exit into a mall is still open. Places inside a hall as goals of the guide ("Avenue K", "Suria KLCC door"), and an exit into a mall.
5. Slanted rooms (the real tunnel from the stairs is diagonal).
6. A colour key for the ceiling over the platform doors, and the list of column places for `room.build` (see the places note, number 2).

## Trap: walls of the street stairs
The walls of street stairs (`entrances()` in `stations.js`) reach down to `e.y - 6` and block a hall floor under them. Keep the
foot of hall escalators out of the stairs' footprint. At KLCC exit A must start at u <= -79.

## Checked and not checked
- Checked: tests (including the walk from the escalators to the door of Suria KLCC and to Avenue K, and both stairs both ways);
  the guide from the platform to three places on the street; the canopy, the halls and the tunnel in the game on "medium", "high" and
  "lowest", by day and at night; Street View, videos and the page of the operator.
- Not checked: a phone or an old device; `check:devices`; a real floor plan; the lifts; anything inside the malls.

## Lines for NEXT.md
- KLCC: lifts (find their places in a video of the paid area); a lift mechanism and a key for the ceiling over the doors need the
  shared code (docs/places/klcc.md, "Needed from the shared code"); the purple post and the shops beside the portal of Suria KLCC; decide about
  made-up shops on towers (whole city).

## Lines for STATUS.md
- KLCC has its own street stairs (A, B), a walkable hall with both rows of gates side by side (Suria KLCC left, Avenue K right), a
  tunnel of 93 m to the glass doors of Suria KLCC, the front of Avenue K and the dark canopy of Suria KLCC on Jalan Ampang, and a
  platform that looks like the real one (teal columns, silver screen doors with printed panels, pale ceiling, black floor bars).
  Checked against walking videos, Street View of 2018 to 2024, the page of the operator and a photo of 2021 (25 Dec 2026). Lifts and
  the mall floors are open.
