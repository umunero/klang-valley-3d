# Handover: Pasar Seni, Merdeka, Plaza Rakyat (25 December 2026)

Branch `claude/place-pasar-seni-312d2f`, pull request 7 against `main`. **It needs `shared-code` and `bukit-bintang-looks` in `main` first**: `bukit-bintang-looks` is
merged into the branch, and `shared-code` too (the guide walks to the exits of the raised stations, the gallery for far exits). Without `shared-code` nobody can
leave Plaza Rakyat on foot and exit D of the LRT Pasar Seni does not work.
What matches the real places and what does not: [pasarseni.md](../places/pasarseni.md), [merdeka.md](../places/merdeka.md).

## Done

- **Pasar Seni:** the exits (A and B only; C is the link), glass entrances after Street View, the ticket hall of the MRT to walk through, the
  gates of Petaling Street, the temple with its wings and gate tower, Central Market with its real front, the bus hub with railings and kerbs.
  Test: `tests/pasarseni.test.js`, `tests/pasarseni-hall.test.js`.
- **Merdeka:** the ticket hall to walk through (gates with the 14 blades of the star, pillars with the state flags, the Rukun Negara wall, the flag
  mural), entrance A (flat steel roof), B (dark hood with a lit edge), D (the door of 118 Mall), Stadium Negara, Stadium Merdeka, the covered walkway from
  Plaza Rakyat to Pudu Sentral. Test: `tests/merdeka-hall.test.js`.
- Small additions to shared files, all optional for other stations: `plan.links` (stairs to the other station of the same place) and `plan.body` (the
  guide only points at places a person can walk to) in `src/stations/hall.js`; `rim` and `edge` in `crystal()` in `src/stations/parts.js`; `hide`
  circles for the map blocks of the stadiums in `shared/stations.js`.
- The circle of the Merdeka file is now x -1097, z 1778, r 400, so that the walls of the stadiums and the walkway are found when somebody walks there.
- **Stadium Merdeka, corrected the same day (second round):** the covered stand with the shell roof, the grandstand, is on the **west** side, not the east; the
  block of the map there (94 m x 31 m, drawn as flats with shops) is the grandstand and is now hidden and built in its place (`hide` circle at -1264.7, 2033.8).
  The east side is an open terrace with the old scoreboard. Sources and what is not known: the part "What stands on the west side" in
  [merdeka.md](../places/merdeka.md).

- **Second round, 25 December 2026 (the lead's questions):**
  - `origin/shared-code` merged into the branch (twice, the second time for the guide that leads down to the foot of a bridge or stairs first). No clash.
  - Plaza Rakyat: exit A (AG8 and SP8) from `u` -48 to -46.38, because a column of the viaduct stands at -48.8 next to the stairs.
  - Exit D of the LRT KJ14: looked up. The map's block there is a real covered corridor (Street View Oct 2024, OpenStreetMap), so nothing was hidden and
    the exit stays where it works (27 m). Sources in [pasarseni.md](../places/pasarseni.md), "Exit D of the LRT".
  - 118 Mall, Pudu Sentral and the sides of Central Market: a plain front over the made-up shop names the city painted on their walls (`plainFront()` in
    `src/stations/merdeka.js`, `sides()` in `src/stations/pasarseni/market.js`). [merdeka.md](../places/merdeka.md), "The fronts of 118 Mall and Pudu Sentral".
  - New test `tests/ways-out.test.js`: with the real guide, from every exit to every platform and back, at KJ14 (exits D, E) and AG8/SP8 (exit A). The two MRT
    stations are walked the same way, all exits and both directions, in `tests/pasarseni-hall.test.js` and `tests/merdeka-hall.test.js`.

## Joining with the other places

Since the second round `shared-code` is merged into this branch, without a clash; the clashes below were found by the lead before that and may be out of date.

Told by the lead session. It tried this on 25 December 2026 in a test copy, in this order: `main` (ede66a1), the walk at Masjid Jamek (6c63698),
`bukit-bintang-looks` (eb678e6), KLCC (a4f7b45), KL Sentral (aa4bf70), Pasar Seni (52dee99). I did not try it myself.

- The walk, Bukit Bintang and KLCC join without a clash.
- KL Sentral and Pasar Seni clash in `shared/stations.js` (known already): keep the block of every station.
- **New (not in `docs/NEXT.md`):** Pasar Seni and KLCC clash in `src/stations/hall.js`, at the start of `build()`. Keep both: my line
  `const ups = [...exits, ...(plan.links ?? [])].map(rect), downs = wells.map(rect);` and then the block of KLCC that begins with `if (t.s && t.st) {`.
- Take out the line in `tests/klsentral.test.js` that expects nothing for `KG16`.
- Result: 269 of 269 tests pass and the build passes. The file of the city grows from 967 to 1,239 kB (zipped 292 to 395 kB), over the 1,200 kB at which the build warns.
- `npm run check:devices` on this Mac, one round, `main` against the joined version, in turns: 60 pictures a second on every imitated device that shows the
  city (the weak phone 59 in the KLCC park with both), no errors. This Mac has a strong graphics chip, so this says nothing about simple ones: the Surface has to
  measure that.
- The stadium fix of the same day (after that test) changes only `src/stations/merdeka/stadium.js` and one `hide` line of Merdeka in `shared/stations.js`.

## For session C: the two links

Nothing of this is built. The game only changes the station (`plan.links` calls `travel.changes(s)`, "Change to ..."). Written down here:

**1. Pasar Seni, MRT KG16 to LRT KJ14 (exit C, 65 m, paid to paid).**
- MRT end: the stairs of Entrance C at the end of the long arm of the hall: hall `u` 78, `v` 7.5, going west; in the world the foot is at about
  (-1775.4, 1713.3) and the top of the stairs at (-1768.7, 1712.8). The hall floor is 9 m above the rails (y 32.0).
- Way (video, 25 December 2026): from the paid concourse a long escalator (30 to 36 seconds) and stairs go up to the bridge level, board "Pintu C";
  then a glazed bridge over Jalan Sultan Mohamed, 40 m and more, with a few stalls; then the LRT concourse (level 1), and up again to the platforms.
  There are no gates in between (paid to paid): the gates are the ones of each station on the street side.
- The LRT middle is at (-1810.9, 1705.6), 42.7 m from the top of the MRT stairs. The LRT concourse is 5.4 m under the platform (y 42.8). So the link has to
  climb about 11 m in 65 m of way.
- Not known: the exact wording of the real signs, the width of the bridge, where the stalls stand.

**2. Merdeka, MRT KG17 to LRT Plaza Rakyat (exit C, 180 m, paid to paid).**
- MRT end: the stairs at the end of the paid hall: hall `u` 11, `v` 12, going north (world about (-1041.1, 1723.7) at the top). OpenStreetMap has the corridor
  start at `u` 27, `v` 26 of the station frame (world (-1051.8, 1709.8)), 17 m further north-west.
- OpenStreetMap (level -2): a corridor in the world (-1051.8, 1709.8), (-1050.7, 1701.3), (-1044.3, 1674.1), (-1042.0, 1609.8), (-1079.9, 1544.5),
  (-1078.4, 1518.2), (-1074.2, 1512.4), (-1064.6, 1502.8): 223 m on the map; the sources say 180 m. A lift at (35, 25) of the frame. The corridor ends at
  `u` 32.8, `v` -1.4 of the Plaza Rakyat frame, the old concourse below the raised platforms.
- Way (video): from the paid concourse a group of escalators up; then a long white corridor (white panel walls, black skirting, light granite floor with a black
  line for blind people), one travelator, a stretch with a skylight; a portal with the name "Plaza Rakyat" leads into the old LRT concourse (cream round columns
  with bands, a dark ceiling with pipes, red-flap gates); then one long escalator up to a side platform.
- The MRT hall floor is at y 43.0, the ground at Plaza Rakyat about y 50.6: the way climbs about 8 m. Not known: how the climb is shared between the
  escalators at the start and the slope.

**3. Exit D of the LRT KJ14: decided, nothing to build.** The real exit D is about 59 m north of the middle, in a covered corridor at level 1 that the city
map draws as a closed block. The block is real, so the game keeps D at 27 m, where the gallery of the shared code reaches it. See
[pasarseni.md](../places/pasarseni.md), "Exit D of the LRT". If somebody wants it at the real place later: the corridor needs a way through the block
(open sides, not a house) and a longer gallery; that is shared code, not a station file.

## Needed from the shared code

**What a walkable link needs:** a place for the corridor between two stations that are not one room (the two halls are 115 m and 270 m
apart); the player's height following the floor along the corridor; `world.underground` and `travel.room` for a way that is under the ground for a part
and over it for another; the other station's concourse as a room (the LRT stations have none: they are raised, with a generic concourse); the guide
pointing along the corridor (`Hall.next()` now sends it to `plan.links[0]` on a `change` leg and stops there).

**Smaller things**
- Island platform of the raised stations (KJ14 is one): a bench 1.9 m wide stands in the middle of the platform 2.2 m in front of the top of the stairs
  (the rule `busy.some(... u > x - 2 ...)` in `src/transit/stations.js` keeps benches 2 m from the stairs), and the point of the guide is just behind it.
  Somebody who walks straight to the point is stopped by the bench and has to step around it. The test walker does that; a player will too, but the arrow
  leads into the bench. The point or the bench could move to the side.
- `hallInside` at `src/transit/stations.js:1168` reads `s.own.part(...)`. A station without a file of its own (a test without the file glob) crashes it.
  Guard it with `s.own &&`.
- Hall exits that are named differently from `s.exits` end up as exit 0 (`Hall.up()` looks the name up).
- For stations with a hall the generic menu "Exit A / B / D" and "Change to" does not come any more; links only via `plan.links`.
- The map has the walkway to Pudu Sentral as footways on the ground; the real one is partly raised. The walkway in the game is on the ground too.
- Stadium Merdeka: the deck of the pitch is level, but the ground on the west side is 5 to 8 m lower (terrain of the game: 45.6 to 49.9 m at the wall against
  53.35 m for the deck). So the back of the grandstand and the wall of the stands stand taller there than on the photographs (the foyer is 9.2 m over the ground,
  the plain wall above it about 4 m) and the wall is about 15 m high at the south-west corner. A level cut for the pitch (like `level` in `shared/landmarks.js`)
  would fix it.

## Still a guess

- The hall of Pasar Seni and the hall of Merdeka: only the places of the entrances and the links are from the map; the rooms, pillars and boards are made up
  after videos and photos. The real Merdeka station has two halls and the game one.
- The raised stations KJ14 and AG8/SP8, both platforms: the shared look. Plaza Rakyat is an old station with a very different concourse.
- Temple hall and court; Central Market behind its front; paving lines; bus bay positions are from OpenStreetMap, lines from klia2 (15 Nov 2026).
- Heights of the stadiums and of the floodlight towers (estimated from pictures); the places of the 14 openings of Stadium Merdeka; the doors and windows of the
  back of its grandstand; the span of its roof (no source found).
- Merdeka 118: plan matches OpenStreetMap, glass not compared with photos. Not changed. The name "Menara Merdeka Maybank" is an owner question.
- 118 Mall, Pudu Sentral, the sides of Central Market: the plain fronts (panels, plinth, band) are stand-ins: the real fronts are **not known** (118 Mall: Street
  View Jun 2024 shows it under building works; Pudu Sentral and the sides of the market were not looked up).
- Other well-known buildings in the three places (Dayabumi, the post office, the schools, the hospital): not built, so nothing was covered. If somebody builds a front
  on a block of the map, look at its other walls: the city paints made-up shops there.

## Blender (allowed since 25 December 2026)

**No shape in this branch comes from Blender.** All of it is made in code. The work was done before the shared tool was out, and what already
works was not built again. Shapes that are clumsy in code (curved, folded, rounded) and could be made with the tool later, with their size and
where the measure comes from. Stairs, walls, halls, streets and signs stay in code.

| Shape | Where it is now | Size | Measure from |
| --- | --- | --- | --- |
| Gate tower of the Sri Maha Mariamman Temple: the rows of figures and niches on each tier, the curved ends of the tier roofs, the barrel roof and the three finials | `src/stations/pasarseni/temple.js`, tiers and `crown()` | 7 tiers, 7.8 m wide at the foot to 3.4 m at the top, 21 m to the crown, 22.9 m in all | Commons pictures Aug 2024 and 2019, Street View Jun 2024; 22.9 m from Wikipedia and klia2. The number of tiers and figures: not known |
| Shell roof of the grandstand (west side) of Stadium Merdeka: thin curved shells with a sharp point where two meet | `src/stations/merdeka/stadium.js`, `roof()` | 14 units over 94 m, each a shallow arch 1.5 m high, the roof 14.4 m deep from the back beam to the front edge | Wikipedia (the biggest cantilever shell roofs in the world), OSM (94 m) and Commons pictures of Sep 2024. The real sizes of the roof: not known |
| Hood of entrance B at Merdeka, folded to a point | `src/stations/merdeka/entrances.js`, `hood` (a box with a slanted front) | 18.5 m long, 4.4 m wide, 4.6 m high at the mouth and 3.6 m at the back | Commons photo of entrance B, looked at on 25 December 2026. The real size: not known. The stairs and the walls under it stay in code |
| Dome of Stadium Negara and its steel struts | `src/stations/merdeka/negara.js` | about 92 m across, 14 m high; 12 A-frames of tubes | Pictures of 2018 and June 2024 (the heights are estimated). Good enough now |

Needed from the shared code for Blender: nothing so far.

## Seen, not built

- Merdeka: the yellow stripes on the platform wall panels; the real hood of entrance B (folded, pointed); the black block behind entrance A; the stone wall beside B.
- Pasar Seni: the "Confluence" theme on the platforms; the buses; Kasturi Walk, Guan Di temple, Sin Sze Si Ya temple.
- Not seen at all: the Jalan Tun Tan Cheng Lock gate of Petaling Street.
- Street View: `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=LAT,LON&heading=DEG`.

## Open, in order

1. A walkable link at both places (job 7a, session C).
2. The look of the raised stations KJ14 and AG8/SP8 and of Plaza Rakyat's old concourse, after videos.
3. Hospital Tung Shin, the schools, Pudu Sentral itself.
4. Merdeka 118 glass after photos; the owner's decision about the name.
