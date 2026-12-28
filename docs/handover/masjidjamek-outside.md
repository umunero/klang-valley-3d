# Handover: Masjid Jamek from outside (H2, session B4)

Branch `place-masjid-jamek`, 25 December 2026. What was looked up, what matches and what does not: [docs/places/masjidjamek.md](../places/masjidjamek.md).
The rooms, the signs and the walk between the stations are those of session C: [masjidjamek.md](masjidjamek.md). This page does not change them.

## What has to go in first

1. **Pull request 8** (the walk of C), then **pull request 10** (`shared-code`, finished). This branch has both in it.
2. `bukit-bintang-looks` has no pull request yet. It is merged into this branch (commit `027e480`), because its shared pieces were newer.
   Whoever merges it first changes nothing here.
3. Then this pull request shows only these files: `src/stations/masjidjamek.js`, `shared/stations.js` (one entry), `src/landmarks/jamek.js`,
   `tests/masjidjamek-outside.test.js`, and the two pages about Masjid Jamek in `docs/`.

`shared/stations.js` will clash with pull request 7 (Pasar Seni) and the other places at the end of the list `SITES`. Keep all blocks.

## Done

- **The building north of the mosque.** The map has it (OSM way 581467276) without height or use, so the game drew a 16 m house of shops with made-up
  names. It is hidden (`hide` in `SITES`, entry `masjidjamek`), and the real one is built new in `src/stations/masjidjamek.js`: red brick with white
  pointed arches, white walls between dark bands, a stepped roof and a low wall with small spikes. 35 m × 13.6 m, about 8.3 m high. Closed on all
  sides, collision walls on all four.
- **The ground around it** is red-brown brick with white lines now, not grey: the plaza north of it, a strip south and a strip east. It follows the
  terrain and lies 8 cm above it, because the road material pulls the footpaths of the map towards the camera.
- **The courtyard of the mosque** has dark grey tiles with red brick bands, as in the picture of December 2017, not pale marble with prayer mats
  (shader of `src/landmarks/jamek.js`, no new triangles).
- **Weak devices** ("lowest", "low"): arches without cusps, bigger paving squares, no spikes. Triangles: far 6,573 (2,726 on weak devices), near 344
  (0 on weak devices).
- **Test:** `tests/masjidjamek-outside.test.js`: the house of the map is hidden and nothing else; the building is closed and no road or path goes
  through it; the paving lies 8 to 11 cm above the ground.

## Checked

- `npm test`: 384 pass, 0 fail. `npm run build` works. This is with the finished `shared-code` merged in (6fd7c53).
- The tests of C's walk (`passage`, `guided`, `unguided`, `street`, `view`, `signs`) were also run with the station file registered as
  in the browser, so that the stations have an `own`: 95 pass.
- **In the game, with the guide**, on the finished `shared-code`: (1) Pasar Seni to Bandaraya: KJ13 platform, escalator, gates, the passage under the
  street, stairs, platform 1 of AG7, nobody stuck, 26 s at a run; (2) Pasar Seni to the mosque: out by exit D, over the new ground, to the mosque gate,
  9 s. The arrows lie above the brick.
- **Looked at:** by day on "lowest" and "high", by night on "high": from the plaza in the north-east, from the south-east corner, along the
  arcade at eye height, from the courtyard, from 20 m up, and where the brick meets the plaza of C.
- Mended on the way: from 20 m up the footpaths of the map showed through the first paving (6 cm). It lies 8 cm above the ground now.

## Not checked

`npm run check:devices` (not allowed for this job). A real phone, Safari, Firefox, a simple graphics chip. The west face at night. The inside of the arcade:
no picture of it was found. The faces to the north, east and west were not seen in any picture: **not known**, they are a guess.

## Needed from the shared code

For the people who own `src/world/` and `src/transit/`. B4 did not touch them.

1. **A colour for paved ground.** The brick plaza is made of squares (3 m, 6 m on weak devices) that lie 8 cm above the ground. Painted into the
   ground it would need no triangles and no lift, and the white lines would not turn into dashes far away. `paved` in `SITES` adds the area kind
   `plaza` (grey). A colour or a kind for brick there (`src/world/paint.js`) would do. Then `pave()` in `src/stations/masjidjamek.js` can go.
2. **Done in issue 45 (27 December 2026), see [masjidjamek.md](masjidjamek.md#the-six-entrances-issue-45-27-december-2026). The exits of KJ13 / AG7 / SP7** (code of C, tests in `tests/exits.test.js` and `tests/passage.test.js`). OpenStreetMap has six entrances, the game
   four. The main entrance at street level (−1687.7, 906.8) and the one under the big sloped canopy on the south side (OSM ref C, −1678.6, 970.3)
   are missing. All four exits of the game have the same red-canopied glass kiosk; the real ones are all different (see the table in the places
   page). A `look` for every exit would be enough. Changing exits changes the walk: C or the lead should do it, and walk it again.
3. **The look of the raised station AG7 / SP7:** curved steel ribs over the side platforms, a grey concrete box with a big sloped canopy at the north
   entrance, a footbridge with a glass roof over Jalan Melaka. The key `shell` exists since `shared-code` (Bukit Bintang uses it). Not tried: the
   rooms and the stairs of C stand on the default station, and every way has a test.
4. **The landmark `jamek` is full:** 44,331 of 45,000 triangles. Real details of the mosque (the brick bands, the arcade, the domes) need a bigger
   budget or a model from Blender (`npm run models`, 150 KB at most for B4).
5. **Name signs of the real kind** (a blue plate with white letters) on the stations: other signs now. Code of C.

## Open, for the next person

| What | Why not done |
| --- | --- |
| White sails over the plaza (a 3 × 3 array, 14 to 23 m wide) | Seen from above only. A picture of April 2024 shows none. |
| Low blue-grey mosaic wall (about 1 m high, 12 m long, near −1723, 922), stone balls at the road edge, black pots with palms, the iron fence with stone posts, the exhibition boards | Small. Seen in one picture each. |
| Gate posts of red brick with white bands | The only picture has no exact place. |
| The brick laid in a herringbone pattern | Needs the painted ground (point 1). |
| "River of Life" at the meeting of the rivers; the river promenade with its white umbrellas | Not looked up in this round. |
| The inside of the arcade, and the north, east and west faces | No picture found. Look for videos of the visitors' route. |
| Oriental Building at (−1646.8, 939.1) | The map's block with made-up shops. The real look is not known. |

## Lines for NEXT.md

- H2, outside: the building with the arches, the brick ground and the courtyard floor are done (branch `place-masjid-jamek`). Open: the exits (the main
  entrance and OSM ref C are missing), a shell for AG7/SP7, brick as painted ground, the river side. See [masjidjamek-outside.md](masjidjamek-outside.md).
