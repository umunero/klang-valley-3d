# Abdullah Hukum (KJ17): hand-over

B3, 25 December 2026. What it looks like and where it differs from the real place: [docs/places/abdullahhukum.md](../places/abdullahhukum.md).
Branch `place-abdullah-hukum-bandar-utama`, cut from `shared-code`, with `bukit-bintang-looks` merged in.

## What is in it

| File | What |
| --- | --- |
| `src/stations/abdullahhukum.js` | The station (`shell`: roof, deck, legs), the link bridge to KL Eco City with its piers and its end (`far`), two bus stops (`near`), one door in the hall (`doors`) |
| `shared/stations.js`, entry `abdullahhukum` | Exits A and B as in OpenStreetMap; the map's covered stairs along the west front are dropped; the end of the map's NW footbridge moves to the height of the hall; the slab at the end of the bridge is hidden; the three `links` of the bridge |
| `shared/stations.js`, function `mend()` | One word added: a link made with `own(...)` is also `steel` for the world, wherever it lies (see below) |
| `tests/abdullahhukum.test.js` | Exits against OpenStreetMap; the walk from both exits to both platforms and back, led by the guide; the bridge (lines equal the list of places, height at the door, slopes, piers, room over roads) |
| `tests/stations.test.js` | One line: `const bb = files.find((f) => f.id === 'bukitbintang')`. It was `const [bb] = files`, the first file, and with more files there it takes another one |

No file in `src/transit/`, `src/world/` or `src/core/` was changed.

## Needed from the shared code

1. **`steel` holds one circle, and a second site overwrites the first.** `mend()` sets `e.steel` on every road of every tile for each site with a `steel`
   key, so a second site turns the footbridges of Bukit Bintang back to concrete (the test "the steel footbridges lie where the map has them" fails).
   B3 did not use the key. Instead `mend()` marks links with `own` as steel itself (`steel: !!line.own` where the link is pushed). Better: keep `steel`
   as it is, but make it add (`e.steel ||= ...`) and only for tiles near the site.
2. **Footbridges of the map have no roof.** The NW footbridge at Abdullah Hukum (OSM way 610108966, covered, with a blue steel truss) is drawn
   in concrete without a roof by the world. A key like `covered: [x, z, r]`, which would add walls and a roof to the paths of the map in a circle,
   would help here and at many stations. B3 could only do it with `own` links, which means giving up the map's line.
3. **Covered bridges are built again in each file.** `bukitbintang/bridges.js` and `abdullahhukum.js` both have a bridge made of straight pieces with
   panels, glass, posts, a ceiling and a roof. A helper in `parts.js` (a profile in, the pieces out, with the end wall and a board) would save the
   next one (Bandar Utama has the same) a day. B3 did not move code out of the files of others.
4. **The ticket hall is always the one of the game** (42 m long). Real halls of raised stations are longer, and different: Abdullah Hukum has one
   of 95 m with the guide strips and kiosks. A hall of its own would need `hall` with `rooms` for raised stations too (now only for stations
   below ground).
5. **Done with issue 35, see [doors.md](doors.md).** Before: **the guide only led to exits.** "To: KL Eco City" or "To: Mid Valley" is not a place in the planner. The bridge is walkable, but
   nothing says that the walk to Mid Valley goes through the east door. That is job 7 in `docs/NEXT.md`.

## What the next person should know

- The exit letters A and B are the game's own: the LRT boards seen in Street View show no letters. OSM has the two entrances `subway_entrance` at 12.8 and 45.6 m.
- The map's footways at the west front (the covered stairs, five pieces from (−4298.7, 4281.8) to (−4308.4, 4305.8)) are in `drop`: the exits replace them. If
  the map data is made again (`npm run data:build`) check that the points are still the same, or the old stairs come back on top of the new.
- The height of the bridge: 6.5 m over the street at the hall, 4.1 m after the flight of steps, 7.6 m over the river bank (where the map has
  steps up to the bridge, 7.1 m at (−4216.5, 4367.2)), 3.5 m at the end. Only the steps are from data. **Everything else is a guess.**
- `PIERS` in the station file are chosen where the map has no road, path, house or river within 1 m; the script is in the test (`around()`).
  Over the wide roads in the middle the span is 78 m. A column of the real bridge may stand somewhere that the map does not know.
- Joining: `shared/stations.js` gets one more block at the end of `SITES`. If another branch also adds one, keep both and put `  },` and
  `  {` between them.

## Checked

`npm test` and `npm run build` pass on this branch (see the pull request for the numbers). In the game: both platforms, the hall, the front, the
bridge inside and out, by day and night, on "auto" (it was "medium" on this Mac) and "lowest"; the whole bridge walked in the game on "lowest".
Not checked: real phone, Safari, Firefox, the levels "high" and "low", `npm run check:devices` (by the order of the lead).
