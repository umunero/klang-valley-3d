# LaLaport Bukit Bintang City Centre

Built on 25 December 2026 by a helper of B1, in `src/stations/hangtuah/lalaport.js` (the pictures and names in `lalapictures.js`, the test in
`tests/lalaport.test.js`). It is a part of the Hang Tuah station file (`src/stations/hangtuah.js`); the study of the place is in
[hangtuah.md](hangtuah.md).

Marks as in [bukitbintang.md](bukitbintang.md): **[M]** measured in several sources, **[R]** read off one picture by eye, **[G]** a guess.
Photos and map data are only for looking. Nothing of them is in the game or in the repository. All names are plain letters, no logos, no shop names.

## Sources

| Short | What | Date |
| --- | --- | --- |
| OSM | OpenStreetMap through Overpass: the outline (way 1113555095, 64 corners, `building:levels` 6), the three parts with levels (886576420 has 4, 765229894 has 5, 919678858 has 5), the two round roofs of the atriums, the entrances (nodes), the paths | 25 December 2026 |
| SV | Google Street View: the west end and the round front from Jalan Hang Tuah and from the north-west, the Grand Steps from the north, Jalan Pudu from the east | May and June 2024 (west, north-west, north), April 2024 (east) |
| Map | The map of the game (`public/data`): the five buildings that are the mall (see below) and the ground heights | as in the repository |
| B1 | The brief of the lead of this branch: the door of the link at (-529, 1922), 3 m wide, 3 m high, 6.5 m above the street | 25 December 2026 |

## What it is

A flat-roofed mall with six levels, 27,000 m², on the old Pudu Jail site. Its outline has a round west end, a long slot (the Grand Steps) between the
west body and the north strip, a pocket by the north door, a straight wall of 190 m along Jalan Pudu, a long south front with a round bay
at the south door, and a long arc facing the south-west.

| Wall (corners of the outline) | What the game has | Mark |
| --- | --- | --- |
| Outline, positions of all 64 corners | The outline of OSM, to 0.1 m | **[M]** |
| West end, with the door of the link (62 to 2) | A dark bronze box of horizontal louvres, 16.7 m over the street, with BUKIT BINTANG CITY CENTRE in white letters, and in front of it the porch: a stone base up to the floor of the link, a louvre box over it with the door, a canopy with a lit underside, the name over it, a lit hall behind | **[R]** |
| Round front, north-west (3 to 12) and south-west arc (58 to 61) | Shop floor of glass under a white deck that sticks out 2.4 m, then four floors of vertical bronze slats in two tones with white floor lines, a dark glass band at the second floor, a green strip with trees on the roof edge, the name LaLaport in blue letters on a white band | **[R]** for the north-west (SV); **[G]** that the south-west arc looks the same |
| Mouth and west wall of the slot of the Grand Steps (13 and 14) | The same bronze slats | **[G]** |
| North strip, west face along the Grand Steps (16 to 22) | Curtain wall of blue-green glass with dark mullions every 3.2 m and floor plates, a white edge on top | **[R]** |
| North door (23 to 24) | A prow of glass in white frames, with the name over it | **[G]** |
| Pocket by the north door (25 to 28) | Plain pale concrete | **[G]** |
| East wall along Jalan Pudu (30 to 34; the corners 29 and 35 have the shop floor) | A grey podium, a terrace behind a glass rail, a dark canopy on the second floor, then taupe louvres to the top with stripes of orange, amber and red-orange (0.5 to 3.5 m wide, about every 9 m), thin dark floor lines, the name on the north end | **[R]** |
| South front (36 to 43, with the corner 35) | The shop floor as at the round front, then the same taupe louvres and stripes | **[G]** (not in SV) |
| Round bay at the south door (44 to 57) | Curtain wall of blue-green glass as at the Grand Steps | **[G]** |
| Roof | Flat; the east part and the strip by the Grand Steps have five levels in OSM and stand 2.8 m higher, with a wall where the roofs meet; two round skylights where OSM has the roofs of the atriums (r 9 and 9.5 m); machines of grey metal; the green strip and trees on the round front | outline **[M]**, rest **[G]** |

Heights, in metres above the street at the door of the link (ground 48.3 m above sea level):

| What | Metres | Mark |
| --- | --- | --- |
| First floor (the door of the link, the floors of the shop floor decks) | 6.5 | **[M]**, B1 |
| From floor to floor | 5.1 | **[G]** |
| Roof of the west body and the south | 6.5 + 4 × 5.1 = 26.9 | **[R]**, 26 to 27 m by eye, ± 2 m |
| Roof of the east part and the strip | 29.7 | **[G]** (OSM: one level more) |
| Top of the dark bronze box | 16.7 | **[R]**, 15 to 18 m by eye |
| Shop floor on the south side | The ground is 4 m lower there (44.4 m); the floor lines stay at the same height, so there is one more floor to the street | **[M]** ground, **[G]** floors |

The ground is not flat: it falls from 50.6 m in the north to 44.4 m in the south. Every wall piece takes the lowest ground along it and goes 0.6 m
below it, so no slit is seen.

## The door of the link

`DOOR` in `lalaport.js`: x = -529, z = 1922, the floor of the door 6.5 m above the street (ground + 6.5, so 54.84 m above sea level), 3 m wide, 3 m high.
The porch is the box in front of the west wall of the mall (x from -529 to the wall, z from 1915.9 to 1928.1); its west face stands at **x = -529.0**,
the canopy reaches to x = -531.2. Nothing of the mall is under 12 m over the street in the strip x -600 to -535, z 1912 to 1936 (the test checks every corner
of everything that is drawn, on full and on weak devices). The door looks into a lit hall that is only a picture on the wall of the mall; there is no
way in. An invisible wall stands in the door, from below the ground to above the lintel, so nobody walks through. B1 can take it away
(it is the wall of the porch in `porch()`, the one with x = -529 over the whole width).

## What the map has, and what is done with it

The map has the mall as five buildings. They are hidden (`HIDE` in `lalaport.js`, to be put into `hide` of the Hang Tuah site in `shared/stations.js`)
and drawn here. Their middles (the middle of the corners, as `mend()` takes it):

| Circle `[x, z, radius]` | Map building |
| --- | --- |
| `[-421.2, 1950.8, 3]` | the main part, 16 m, 60 corners |
| `[-372.2, 1910.8, 3]` | the east part, 19.9 m, 31 corners |
| `[-410.3, 1864.6, 3]` | the strip by the Grand Steps, 19.9 m, 18 corners |
| `[-483.5, 1916.3, 3]` | the round roof of the west atrium, 13.2 to 13.9 m |
| `[-404, 1935.6, 3]` | the round roof of the main atrium, 13.2 to 13.9 m |

No other building of the map has its middle inside the outline, and the circles take away nothing else (`tests/lalaport.test.js` checks both with the real `mend()`).
No `tall` is needed: nothing of the map stays standing. The walls of people (`t.wall`) come from this file: one for every wall of the outline, and three for the porch.

What the map has near the mall and is kept: the south podium of Bukit Bintang City Centre (22.6 m, touches the south-west arc), the tower SWNK Houze (96.5 m), the car-park
boxes at the ramp of Entry 2 (-538, 1895), and the boxes of the covered link (B1's). Plaza Tuah 1895 and the prison gate are drawn now, see below.

## Names and pictures

Boards (first sheet): `lalaName` (LaLaport, blue on white; on the round front, the east wall and the north door), `lalaCity` (BUKIT BINTANG CITY CENTRE, white on dark bronze; on
the box at the west end), `lalaDoor` (LaLaport, white on bronze; over the door of the link). Pictures (second sheet): `lalaShopA`, `lalaShopB`, `lalaShopC` (made-up shop windows of 6 m, with
shelves and goods in plain colours, no names, put side by side along the shop floors) and `lalaHall` (a lit hall, seen through the door).

## Numbers

From `tests/stations.test.js` and `tests/lalaport.test.js`: `far` 3,976 triangles on full, 968 on weak devices (24 %); `near` of this file 900 on full, 222 on weak devices (the whole
`near` of Hang Tuah 1,438 and 456). 79 boards on full, 7 on weak devices. Limits: far under 20,000 and 6,000, near under 3,000, weak at most 65 % of full.

Weak devices have 40 corners instead of 64, no shop pictures (the glass of the shop floor is lighter instead), no mullions, floor lines or trees, and only three machines on the roof.

## What differs from the real place

- The mall has no inside. The door of the link and the other doors are painted or shut.
- The doors on the east side (the east door at (-309, 1969), the Metrojaya and Gourmet Street doors), the south door (-414, 1986) and the doors at the car parks are not made; the shop floor
  is a wall of glass with pictures.
- The "ENTRY 2" car-park ramp and the ramp with hedges to the west door are not made. The porch stands on a base of stone instead.
- Colours are read from pictures of 2024 and made flat: no wear, no signs of shops, no flags.
- The wall facing the south-west (and the south front) was not seen in any picture.

## The north side (27 December 2026, issue 44)

In `lalafront.js`. Pictures: `scripts/views/lalaport-north.json`.

| What | What the game has | Mark |
| --- | --- | --- |
| Gate of the Old Pudu Prison | On the outline of the map's thin wall (16.2 x 2.9 m, 8.2 m): white, an arch with shut doors, two eight-sided towers of 11 m with teeth. Front to the north-west | outline **[M]**, white, arch, two towers **[R]**, all sizes **[G]** |
| Behind the gate | The map's half-round building (8.2 m) stays, without shop names (`style` in `shared/stations.js`). What it is, is not known | |
| Plaza Tuah 1895 | The outline and height of the map (14.1 m): glass, three white bands, a white edge, the word TUAH on the west-south-west and east sides | outline, height **[M]**, bands and word **[R]**, where they are **[G]** |
| Grand Steps | In the slot: three flights and three terraces with planters, 6 m up, from z 1850 to 1900. The foot is 10 m wide, the slot 5 to 7 m | wide steps and terraces **[R]**, all sizes **[G]** |

Nobody can get onto the Grand Steps: invisible walls at the foot and the side. The map's steps path there ends blind, so the guide uses it for nothing.
The two boxes of the map are hidden by `HIDE_FRONT` (also in `hide` of the Hang Tuah site).

## Not done (candidates)

- Walking on the Grand Steps (it needs floors for people, as the link has).
- A roof garden with paths.
- Look from above and from inside the train (the roof is flat and plain; nobody sees it from the street).
