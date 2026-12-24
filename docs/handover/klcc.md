# KLCC (KJ10) hand-over

Branch `claude/place-klcc-e5a298`, pushed. Second round of 25 December 2026 (job H3). What matches and what differs, with sources and
dates, is in [docs/places/klcc.md](../places/klcc.md). `bukit-bintang-looks` has to go into `main` first; this branch has merged it
already.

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
- **The platform look** (grey walls, square grey columns, screen doors, teal escalators): left out as asked, waits for a shared-code switch.
- The purple directory post at the north-east corner of Suria KLCC; the shops beside its portal (the generic city draws them).
- Made-up shops at the foot of the towers (for example "Satay" on Menara Maxis): from the generic city (`src/world/buildings.js`,
  `shopart.js`), not from KLCC files. The owner has to decide.

## Needed from the shared code (`src/transit/`)
1. The circle of a station `s.r` (`src/transit/stations.js`, made at lines 63 to 100) should cover all rooms of the hall plan.
   `src/stations/hall.js` raises it for now, in `build()`, so that KLCC works.
2. A way for a station file to replace the shared platform look.
3. Lifts in halls.
4. Places inside a hall as goals of the guide ("Avenue K", "Suria KLCC door"), and an exit into a mall.
5. Slanted rooms (the real tunnel from the stairs is diagonal).

## Trap: walls of the street stairs
The walls of street stairs (`entrances()` in `stations.js`) reach down to `e.y - 6` and block a hall floor under them. Keep the
foot of hall escalators out of the stairs' footprint. At KLCC exit A must start at u <= -79.

## Checked and not checked
- Checked: tests (including the walk from the escalators to the door of Suria KLCC and to Avenue K, and both stairs both ways);
  the guide from the platform to three places on the street; the canopy, the halls and the tunnel in the game on "medium", "high" and
  "lowest", by day and at night; Street View, videos and the page of the operator.
- Not checked: a phone or an old device; `check:devices`; a real floor plan; the platform; the lifts; anything inside the malls.

## Lines for NEXT.md
- KLCC: lifts (find their places in a video of the paid area); the platform look and a lift mechanism need the shared code
  (docs/places/klcc.md, "Needed from the shared code"); the purple post and the shops beside the portal of Suria KLCC; decide about
  made-up shops on towers (whole city).

## Lines for STATUS.md
- KLCC has its own street stairs (A, B), a walkable hall with both rows of gates side by side (Suria KLCC left, Avenue K right), a
  tunnel of 93 m to the glass doors of Suria KLCC, the front of Avenue K and the dark canopy of Suria KLCC on Jalan Ampang. Checked
  against walking videos, Street View of 2018 to 2024 and the page of the operator (25 Dec 2026). Lifts, the platform look and the mall
  floors are open.
