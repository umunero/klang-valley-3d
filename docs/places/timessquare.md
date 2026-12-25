# Berjaya Times Square (Imbi)

Built on 25 December 2026 by a helper of B1, on the branch `b1-helper-timessq`. Code: `src/stations/imbi/timessquare.js` and the files
`times*.js` beside it. Test: `tests/timessquare.test.js`. It goes with [imbi.md](imbi.md).

Marks as in [bukitbintang.md](bukitbintang.md): **[M]** measured in several pictures or from the map, **[R]** read off a picture by eye,
**[G]** a guess. Photos, videos and map data are only for looking. Nothing of them is in the game or in the repository. The only words
are the names of the building itself, in plain letters, without logos.

## Sources

| Short | What | Date |
| --- | --- | --- |
| SV | Google Street View on Jalan Imbi, cars: "16 Jln Imbi" (x -152, z 1637, 37 m from the front, all round), "1 Jln Imbi" (x -257, z 1682), x -352, z 1718 (looking east at the hotel), x -130, z 1835 (south side, Lorong 1/77A) | May and June 2024 |
| SVo | The same car at x -258, z 1708: the north end and the west face of the hotel | December 2020 |
| OSM | OpenStreetMap through Overpass: outlines and levels of the building parts of "Berjaya Times Square", the entrances | 25 December 2026 |
| Map | The map of the game (`public/data`): the buildings that the file hides, the roads | as in the repository |

## What is built, and how sure it is

The frame of the file: `u` runs along the front on Jalan Imbi (east-north-east), `v` runs into the building (south-south-east), from the
north-west corner of the front at (-217.7, 1695.9). All outlines are in it (`timesplan.js`).

| Part | What the file makes | Mark |
| --- | --- | --- |
| Two towers, the "West Wing" (the hotel) and the "East Wing" | 23.5 × 88 m slabs at the two ends of the front, 169 m apart, 203 m high (48 levels), with the corners of OSM; the map had both as plain boxes of 203 m | outline and height **[M]** |
| Shaft of a tower | Brown piers every 6 m on the long sides and every 4.7 m on the short ones, 0.5 m out of dark glass in bands (the shader draws the floors and the lit rooms at night) | the look **[R]**, the spacing **[G]** |
| Crown of a tower | A ledge at 190 m, a band of finer piers to 198 m, a roof, two steps to 203 m, a red light | **[G]** (SV only shows a stepped brown top) |
| Name of the hotel | "BERJAYA TIMES SQUARE HOTEL" on a dark plate, 84 m up on the north end wall, 14 × 1.1 m | the place **[R]** (SV 2024 and SVo, measured by pitch: 80 to 90 m), the size **[G]** |
| Front on Jalan Imbi | 146 m between the towers, 10 levels, 46 m high. 22 deep pilasters (2 m wide, 2.4 m deep) every 6.9 m, a dark foot, dark glass between them, a beam and a band of panels over each bay, a heavy ledge at 20 m that stands out 2.2 m, bands of dark windows with piers above it, a ledge on the roof | rhythm and look **[R]** (SV: about 21 bays), heights **[G]** |
| Porch | In the middle (the main door of OSM is at u 72.9), three bays wide and 6.5 m deep, with three round white columns, three pictures of a warm lobby behind dark glass doors, lamps in the ceiling | the place **[M]**, the rest **[R]** |
| Name of the mall | "BERJAYA TIMES SQUARE" on the front of the heavy ledge over the porch | **[G]** (I saw no readable name there) |
| Parts behind the front | The parts of OSM: front block 10 levels, middle block 12, two back blocks 11, the strip on the south side 10, the black glass bulge 8, the big block in the south-east 7, the long block along the west face of the hotel 11, low parts east of the East Wing | outlines **[M]**, heights **[G]** (levels of OSM × 4.6 m) |
| Walls of those parts | Brown (stone parts) or salmon (south and back) with bands of dark windows, a low wall round the roof; the bulge is black glass | the colours **[R]** (SV, Lorong 1/77A), the windows **[G]** |
| Roofs | Grey, a few plant rooms, and the two round things on the front block (r 6 m, the first with a pointed roof) | the round things **[M]** (OSM), the rest **[G]** |
| Close by (`near`) | Nine bollards in front of the porch, door posts and bars over the lobby pictures, a light at the foot of each pilaster for the night | **[G]** |

Colours (by eye): the stone is a pinkish brown-grey, like cocoa with milk: lighter in the sun, nearly purple in the shade, and not as
orange as a first look at a photo suggests. The towers and the front have one colour.

## What stands in B1's way, and what the file keeps free

- **A plain wall at the north end of the hotel**: in the circle of 14 m round (-235, 1694), up to 12 m above the street, the wall is flat:
  dark stone to 5 m, brown stone to 12 m. Nothing stands out of it. The test `the north wall of the hotel stays plain` looks at every
  point of the file in that circle, so a later change cannot put a pier or a sign there by mistake.
- Above 12 m the north end of the hotel has piers and the name plate, like all sides.
- The file builds the walls that people bump into along the whole outline (the hidden buildings of the map had them). Nobody can walk into
  the porch; the doors are a picture.

## What the file needs from `shared/stations.js` (B1's)

- `hide`: the buildings of the map that the file redraws. Every circle is 1.5 m round the middle of the corners of the building, so no other
  building is caught. They are #11 to #39 of the list of the tile, 29 buildings (both towers of 203 m, the fins of 197 m and 12 m on their sides,
  the front block, the central, back and south blocks, the strips east of the East Wing, the two round roofs). The two low buildings of the map
  in front of the hotel (-240, 1655) and (-230, 1687) are not in it: they belong to the station.
- `tall`: nothing, since all of them are hidden.
- The circle of the site is too small: the East Wing stands 160 m from (-215, 1710) and the south-east corner 180 m. Use a circle round
  (-120, 1725) with a radius of 190 m. Then everything the file builds is inside, and its walls count.
- `bare`: not needed.

## Where the picture differs from the real place

- The real pilasters have a stepped, notched profile, wider at the foot; here they are plain boxes with a pale strip high up. **[R]**
- The real front has a **glass-roofed footbridge** along it at 8 to 15 m and a hedge strip and a big screen on a black pillar in the road.
  Those are not here: the footbridges are the map's, and the screen is an advert.
- The porch of the real front is deeper and has an arched canopy over a dark glass wall; the map has a covered service road under the front
  (3 to 4 m behind the front line, from (-53.8, 1650) to (-220.6, 1699.5)), a drop-off. Neither is modelled; the road stays as the map has it.
- The upper west and south sides of the hotel have terraces and a block with bay windows. Not built.
- The tops of the towers are a guess. The south and back walls are simple: the real ones have sunshades over the windows and roller doors
  at the foot.
- The windows are the grid of the shader: 4 m floors and 1.5 m windows, not the real 4.2 m floors.

## What was looked at in the game, and what not

Looked at (Chrome, 25 December 2026, `?3d`, the still server): the front from 37 m in the road, by day and by night, and at the level "lowest";
the front from a corner of the road to the east; both towers from the north at 70 m up; the whole from 150 m up; the south side from 45 m up; the
east end at street level; the hotel plate from 50 m. Compared with SV from the same place: the rhythm, the colour and the porch look alike.

Not looked at: the west annex and the black glass bulge close up, the roofs close up, the porch from inside, walking against the walls in the game
(only the test checks them), the picture on a phone, the timing on a weak device (`check:devices` was not run), the covered footbridge and the
stair tower of the station against the wall of the hotel (that is B1's).

## Size

`npm test` prints it: far about 4,200 triangles (1,900 on weak devices), near about 500 (140 on weak devices).
