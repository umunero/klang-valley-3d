# Berjaya Times Square (Imbi)

Built on 25 December 2026 by a helper of B1, on the branch `b1-helper-timessq`. Code: `src/stations/imbi/timessquare.js` and the files
`times*.js` beside it. Test: `tests/timessquare.test.js`. It goes with [imbi.md](imbi.md).

Marks as in [bukitbintang.md](bukitbintang.md): **[M]** measured in several pictures or from the map, **[R]** read off a picture by eye,
**[G]** a guess. Photos, videos and map data are only for looking. Nothing of them is in the game or in the repository. The only words
are the names of the building itself, in plain letters, without logos.

## Sources

| Short | What | Date |
| --- | --- | --- |
| SV | Google Street View, cars: "16 Jln Imbi" (x -152, z 1637, 37 m from the front, all round: the front, the porch, the colours of the stone), "Jln Imbi" (x -352, z 1718, looking east at the hotel), "1 Jln Imbi" (x -257, z 1682), "48 Lorong 1/77a" (x -130, z 1835: the south and back walls, the black glass bulge) | May and June 2024 |
| SVo | Older pictures of the same streets: x -258, z 1708 and x -352, z 1718 (the north end and the west face of the hotel, with its name high on the tower), x -41, z 1636 (the north end of the East Wing) | December 2020, July 2018 |
| OSM | OpenStreetMap through Overpass: outlines and levels of the building parts of "Berjaya Times Square", the entrances | 25 December 2026 |
| Map | The map of the game (`public/data`): the buildings that the file hides, the roads | as in the repository |

## What is built, and how sure it is

The frame of the file: `u` runs along the front on Jalan Imbi (east-north-east), `v` runs into the building (south-south-east), from the
north-west corner of the front at (-217.7, 1695.9). All outlines are in it (`timesplan.js`).

| Part | What the file makes | Mark |
| --- | --- | --- |
| Two towers, the "West Wing" (the hotel) and the "East Wing" | 23.5 × 88 m slabs at the two ends of the front, 169 m apart, 203 m high (48 levels), with the corners of OSM; the map had both as plain boxes of 203 m | outline and height **[M]** |
| Shaft of a tower | Brown piers every 6 m on the long sides and every 4.7 m on the short ones, 0.5 m out of dark glass in bands (the shader draws the floors and the lit rooms at night) | the look and about 6 m between the piers **[R]**, the 4.7 m on the short sides **[G]** |
| Crown of a tower | A ledge at 190 m, a band of finer piers to 198 m, a roof, two steps to 203 m, a red light | **[G]** (SV only shows a stepped brown top) |
| Name of the hotel | "BERJAYA TIMES SQUARE HOTEL" on a dark plate, 84 m up on the north end wall, 14 × 1.1 m | the place **[R]** (SVo: on the north end wall, 80 to 90 m up), the size **[G]** |
| Front on Jalan Imbi | 146 m between the towers, 10 levels, 46 m high. 22 deep pilasters (2 m wide, 2.4 m deep) every 6.9 m, a dark foot, dark glass between them, a beam and a band of panels over each bay, a heavy ledge at 20 m that stands out 2.2 m, bands of dark windows with piers above it, a ledge on the roof | rhythm and look **[R]** (SV: about 21 bays), heights **[G]** |
| Porch | In the middle (the main door of OSM is at u 72.9), three bays wide and 6.5 m deep, with three round white columns, three pictures of a warm lobby behind dark glass doors, lamps in the ceiling | the place **[M]**, the rest **[R]** |
| Name of the mall | "BERJAYA TIMES SQUARE" on the front of the heavy ledge over the porch | **[G]** (I saw no readable name there) |
| Parts behind the front | The parts of OSM: front block 10 levels, middle block 12, two back blocks 11, the strip on the south side 10, the black glass bulge 8, the big block in the south-east 7, the long block along the west face of the hotel 11, low parts east of the East Wing | outlines **[M]**, heights **[G]** (levels of OSM × 4.6 m) |
| Walls of those parts | Brown (stone parts) or salmon (south and back) with bands of dark windows, a low wall round the roof; the bulge is black glass | the colours **[R]** (SV, Lorong 1/77a), the windows **[G]** (the real ones are small and recessed, with sloping sunshades) |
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

- `hide`: the buildings of the map that the file draws over, 23 of them. Every circle is 1.5 m round the middle of the corners of the
  building, as `mend()` finds it; run through the real `mend()` it takes away these 23 and no other building (1,326 become 1,303 in the two
  tiles round the mall):

  ```js
  hide: [
    // Berjaya Times Square: the two towers (203 m), the front block, the blocks behind it, the strips beside the towers, the two round roofs.
    [-53.8, 1692.0, 1.5], [-215.6, 1741.1, 1.5], [-51.4, 1656.8, 1.5], [-40.9, 1688.9, 1.5], [-30.9, 1720.7, 1.5], [-76.5, 1663.8, 1.5],
    [-66.2, 1696.0, 1.5], [-202.9, 1737.6, 1.5], [-192.8, 1769.4, 1.5], [-142.8, 1770.5, 1.5], [-158.3, 1795.0, 1.5], [-129.4, 1741.1, 1.5],
    [-64.0, 1785.6, 1.5], [-136.6, 1713.9, 1.5], [-47.3, 1666.3, 1.5], [-33.1, 1710.7, 1.5], [-38.9, 1688.0, 1.5], [-222.0, 1766.9, 1.5],
    [-230.3, 1745.3, 1.5], [-183.6, 1765.4, 1.5], [-158.8, 1701.5, 1.5], [-125.4, 1694.4, 1.5], [-80.9, 1733.8, 1.5],
  ],
  ```

- **Not hidden on purpose**, because the file does not draw them (they stay as the map's boxes): (-56.1, 1727.7) 12 m, a strip in the gap
  between the front block and the East Wing; (-228.1, 1744.6) 197 m and (-217.9, 1776.4) 197 m from 44 m up, two bay-window blocks on the west
  face of the hotel (12 m wide, 2.5 m out); (-51.9, 1808.3) 32 m, a 734 m² strip that runs along the south wall of the south-east block;
  (-38.0, 1730.6) and (-21.2, 1726.3), 12 m, low parts at the south end of the East Wing. The two buildings of the map in front of the hotel,
  (-240.2, 1654.6) and (-229.9, 1686.6), are the station's link (B1's): not touched.
- `tall`: nothing.
- **The circle of the site has to grow**: the far end of the file is 243 m from (-215, 1710) (the circle of the placeholder has r 150), so its
  walls and, from far away, its pictures would be cut. Use a circle round (-120, 1725) with r 190: the farthest point of the file is 148 m
  from that centre, and the west end of the station about 145 m.
- `bare`: not needed.
- The map has a **covered service road** (flags `COVERED`, so it is not drawn in 3D) along the whole front 3 to 4 m behind the front line,
  from (-53.8, 1650.1) to (-220.6, 1699.5), and parts of it inside the building. It does no harm, but it shows that the real ground floor
  of the front is a drive-through lane, deeper than the 2.4 m the file recesses the lower wall.

## Before the front (27 December 2026, issue 44)

In `timesbridge.js` (footbridge, canopy, screen) and `timesstreet.js` (hedge). `tests/timesfront.test.js` checks that columns, pillar and hedge
are on no road or path of the map. Pictures: `scripts/views/timessquare.json`.

| What | What the game has | Mark |
| --- | --- | --- |
| Footbridge | Along the whole front, u 1 to 146, 1.2 to 5.2 m out from the pilasters, 8 m to 14.8 m over the street: a deck, glass sides, a round glass roof on white ribs | that it is there, glass roof, 8 to 15 m **[R]**; width, ribs, ends **[G]** |
| Its columns | Five, under the pilasters 5, 8, 13, 18 and 20, where nothing is in the way | **[G]** |
| Porch | 9.5 m deep now (6.5 m before), a dark glass wall over the doors | deeper **[R]**, the metres **[G]** |
| Canopy | An arch from side to side of the porch, 4.8 m at the sides and 7.4 m in the middle, 4.2 m out | arched **[R]**, the sizes **[G]** |
| Big screen | On a black pillar 98 m along the front, 13.2 m out, 9 x 5 m, 8 m up. It shows shapes of colour: no words, no advert | that it is there **[R]**, place and size **[G]** |
| Hedge | 0.85 m high, 13.2 m out, from u 46 to 140 with gaps | a hedge strip **[R]**, place, length, gaps **[G]** |

Nobody can get onto the footbridge. It joins nothing: the real one's stairs and doors are not known.

## Where the picture differs from the real place

- The real pilasters have a stepped, notched profile, wider at the foot; here they are plain boxes with a pale strip high up. **[R]**
- A drive-through lane runs under the real front (see the covered service road above). It is not modelled.
- West of u 46 there is no hedge: a path of the map runs there.
- The upper west and south sides of the hotel have terraces and blocks with bay windows. Not built; two of the blocks stay as the map's boxes
  (see `hide`).
- The tops of the towers are a guess. The south and back walls are simple: the real ones have sunshades over the windows and roller doors
  at the foot.
- The windows are the grid of the shader: 4 m floors and 1.5 m windows, not the real 4.2 m floors.

## What was looked at in the game, and what not

Looked at (Chrome, 25 December 2026, `?3d`, the still server, with the buildings hidden and the circle of the site widened by hand, as in
the lists above): the front from the road 37 m away, by day and by night, and at the level "lowest"; the front and the East Wing from the road
to the east at night; both towers and the roofs from 45 to 150 m up; the south side from 45 m up; the east end at street level; the plate of the
hotel from 46 m away, level with it. Compared with SV from the same place: the rhythm, the colour and the porch look alike.

Not looked at: the west annex and the black glass bulge close up, the roofs close up, the porch from inside, walking against the walls in the game
(only the tests check them: the front line and the outlines have walls, and nothing stands out of the plain wall of the hotel), the picture on a
phone, the timing on a weak device (`check:devices` was not run), the covered footbridge and the stair tower of the station against the wall of
the hotel (that is B1's).

## Size

`npm test` prints it: far about 4,200 triangles (1,900 on weak devices), near about 500 (140 on weak devices).
