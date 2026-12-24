# KLCC (KJ10) hand-over

Branch `claude/place-klcc-e5a298`, not pushed. Commits: `aa2f1f3` (stairs, hall, tunnel, Avenue K front),
`000a826` (video and Street View check, grey hall colours, notes).

## Done
- Own street stairs A and B at the OpenStreetMap places, bus stops, signposts, palms.
- Walkable hall: gates, ticket machines, tunnel (121 m) to the glass door of Suria KLCC, junction with A/B marks, Avenue K shop front.
- Front of Avenue K along Jalan Ampang (corners from OSM way 390547190).
- Tests: `tests/klcc.test.js` (5). `npm test` 175 pass, `npm run build` works. `check:devices` not run.

## Guesses
- Hall size, gate count, machine places, escalator places: no floor plan found.
- Side of Avenue K (we put it east, along the platform). Real tunnel is about 90 m; ours is longer.
- Palm places, Avenue K canopy and panel pattern, lifts (not built).

## Seen, not yet in `docs/places/klcc.md` (all 25 Dec 2026)
- Video https://www.youtube.com/watch?v=DcIbd3TcLXg (Jalan Jalan MRT): at 0:23 the teal gates; at 0:44 a wide straight tunnel
  with grey panel walls and stone floor; at 1:05 a blue "Jalan Ampang" sign at a junction. The doc has these already in short.
- Street View, Persiaran KLCC 3.15755, 101.71365 (image Mar 2021): Isetan front of Suria. No sail canopy seen.
- Other videos found, not watched: "KLCC LRT to Avenue K's Food City" and "KLCC LRT to Aquaria KLCC" (Jalan Jalan MRT),
  "Walking From KLCC Station To Avenue K" (Walking Withme, 2022). Use these for the Avenue K side and lifts.

## Open, in order
1. Platform: still the shared look.
2. Side of Avenue K.
3. Lifts.
4. Suria sail canopy on the Ampang side.
5. Petronas Towers: close comparison (only outline checked).
6. Made-up shop names on towers (for example "Satay" on Menara Maxis): from the generic city
   (`src/world/buildings.js`, `shopart.js`), not from KLCC files.

## Needed from `src/transit/stations.js`
- A way for a station file to replace the shared platform look: round white columns with a red band and dark walls
  (grey square columns, grey walls, screen doors).

## Trap: walls of the street stairs
The walls of street stairs (`entrances()` in `stations.js`) reach down to `e.y - 6` and block a hall floor under them.
Keep the foot of hall escalators out of the stairs' footprint. At KLCC exit A must start at u <= -79.

## Checked and not checked
- Checked: tests, build, stairs by day and night, "lowest" level, hall, Suria, Convention Centre and Avenue K fronts in the game.
- Not checked: `check:devices`, a real floor plan, the Avenue K side, lifts, the platform, the Petronas close look.

## Lines for NEXT.md
- KLCC: let a station file replace the shared platform look; check the side of Avenue K and the lifts with the Avenue K walk videos;
  build the Suria sail canopy; compare the Petronas Towers close; decide about made-up shops on towers (whole city).

## Lines for STATUS.md
- KLCC has its own street stairs (A, B), a walkable hall (gates, tunnel to the door of Suria KLCC, Avenue K front) and the front of
  Avenue K. Checked against one walking video and one Street View look (25 Dec 2026). Hall plan, platform look and canopy are open.
