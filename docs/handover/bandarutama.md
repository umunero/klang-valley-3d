# Bandar Utama (KG09): hand-over

B3, 25 December 2026. What it looks like and where it differs from the real place: [docs/places/bandarutama.md](../places/bandarutama.md).
Branch `place-abdullah-hukum-bandar-utama` (the same as [Abdullah Hukum](abdullahhukum.md)), cut from `shared-code`, with `bukit-bintang-looks` merged in.
`shared-code` was merged in again later the same day (up to `f22f160`, with the new walking tests of the stations): 398 tests pass.

## What is in it

| File | What |
| --- | --- |
| `src/stations/bandarutama.js` | The station (`shell`: a vault roof in dark charcoal, a deck with the light blue girder, louvre walls and posts, the board on the girder), the two covered links with their piers and end walls (`far`), two bus stops (`near`), two doors in the hall (`doors`) |
| `shared/stations.js`, entry `bandarutama` | Exits A and B as in OpenStreetMap (B at 63.9 m, A at the head of the Parking Link Bridge, −53.4 m); the map's raised footway to the car park is in `drop`; the two `links`, both `own(wide(…, 3.2))` |
| `tests/bandarutama.test.js` | Ten tests: exits against OpenStreetMap; the walk from both exits to both platforms and back, led by the guide; the boards (no "KTM"); each door at the start of its link and at the height of the hall floor, with the link floor beginning inside the wall; the lines equal the list of places and the world has them as its own; the map's old footway gone; each end at a wall of the map; the piers clear of roads, paths, houses and water; room for vehicles under the links |

No file in `src/transit/`, `src/world/` or `src/core/` was changed. No shape comes from Blender; everything is code, and `npm run models` was not used.

## Needed from the shared code

1. **`steel` holds one circle, and a second site overwrites the first.** See [Abdullah Hukum, point 1](abdullahhukum.md): `mend()` marks links made with `own(...)`
   as steel itself, and Bandar Utama uses the same. Nothing more is needed here, but the key should add and not overwrite.
2. **1 Utama E is a solid block, drawn by the world, without a way in.** OpenStreetMap has it as one thin building (way 825111129, retail, 4
   levels, 300 m long) that includes the 223 m passage. The world draws it as a style 10 ("mall") block of 22 m, and the generator of shop fronts put
   made-up shops and a poster on it: a hairdresser, a stationer, a durian stall. **They were not real.** They are gone now: `style` at
   `id: 'bandarutama'` in `shared/stations.js` (the key that B3 made for KL Sentral, PR 5) draws the block as a plain office block, and a test checks
   it. The two links end at its south-east wall with a board that says "on through the building". Still open: a way to enter a mall (`rooms` or a
   landmark with an inside). B3 built no landmark for 1 Utama: its outside was not looked at from all sides.
3. **Links cannot start at the end of a gallery.** The real entrances are at 64 m and −53 m from the middle of the hall, where the real links begin.
   A gallery under the platforms leads there, but it is closed by a railing, so the game starts both links at the doors of the hall (18.4 m). The
   bridge to 1 Utama is then 70 m, in reality 35 m [paultan.org, 2018]. A `door` that can open on the end of a gallery would fix it.
4. **The ticket hall is always the one of the game** (42 m long). The real concourse is about 117 m [OSM], with a long corridor. A hall of its own
   for raised stations (now only for stations below ground) would help here and at Abdullah Hukum.
5. **Done with issue 35, see [doors.md](doors.md).** Before: **The guide only led to the street exits.** "To: 1 Utama" or "To: 1 Powerhouse" is not a place in the planner. OpenStreetMap has no stairs at this
   station: its two entrances are the heads of the covered links. The two flights of stairs to the lane exist for the guide (`exits`), not because the
   real station has them in that place. If an exit could be "a door to a link", the stairs could go. That is job 7 in `docs/NEXT.md`.
6. **Covered walkways of the map have no roof.** The covered walkway along the west side (OSM way 825111127, 186 m) is a plain footway at 5.8 m in the world.
   A key like `covered: [x, z, r]` (see Abdullah Hukum, point 2) would add walls and a roof to the paths of the map in a circle.
7. **A third copy of the covered bridge.** `bukitbintang/bridges.js`, `abdullahhukum.js` and `bandarutama.js` each build a bridge of straight pieces with panels,
   glass, posts, ceiling, roof and an end wall. A helper in `parts.js` (a profile in, the pieces out) would save the fourth one a day.
8. **The LRT 3 station (SA1) has no file.** The data has it at the same hub, OpenStreetMap has its building (way 1041398065) and a "MRT - LRT Linkway"
   (way 1187663713) between the two stations. The line is not open, so nothing was built.

## What the next person should know

- **The floor of a link must begin inside the wall of the hall.** The floor of the hall ends at the face of its wall (`L.v0 = -9.48`), and the first
  point of each link is 1.5 cm inside it (−9.46 and −9.47 across). With the first points 0.4 m outside, as they were first, people fall at the
  door. This was found in the game, not in a unit test, and now a test checks it. If the width of the hall ever changes, move both first points.
- **Heights.** The link to 1 Utama is level with the hall: 49.57 m above the sea, 9.9 m over the lane at the door and 10.4 m over the ground at the end
  (the ground falls there). The link to 1 Powerhouse goes down from 49.57 m to 46.07 m over 100 m (at most 3.6 %), the map's 5.8 m at the car park. **Only
  the hall level and the car park are known; everything between is a guess.**
- **Piers.** Two on each link, at 46 and 68 m on the one to 1 Utama and at 46 and 84 m on the other. The longest span is 46 m, from the wall of the hall to
  the first pier. They stand where the map has no road, path, house or water. A pier of the real bridge may stand elsewhere.
- **`drop`.** `[-10298.9, 1286.3, -10309.5, 1293.1]` are the first two points of the map's Parking Link Bridge (OSM way 544281861). If the map data is made again
  (`npm run data:build`), check that the points are still the same, or the old footway comes back beside the new link.
- **The side of the highway.** The platforms' east side faces the LDP and has no way down, so every exit, door and link is on the lane side (v < 0).
- Joining: `shared/stations.js` gets one more block at the end of `SITES`, after `abdullahhukum`. If another branch also adds one, keep both and put
  `  },` and `  {` between them.

## Checked

`npm test` and `npm run build` pass on this branch (see the pull request for the numbers). In the game: the station from both sides, the hall,
both doors, both links inside and out, their ends, the stairs and the bus stops, by day and night, on "auto" (it was "medium" on this Mac) and "lowest"; both links walked in the game
on "lowest" in both directions, and the guide's way from each exit to each platform and back, with the walls of the real map.
Not checked: real phone, Safari, Firefox, the levels "high" and "low", `npm run check:devices` (by the order of the lead).
