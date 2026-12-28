# The trains (job 9b), notes of B6

One line after the other, each with its own commit. Where the photos and the table in `docs/NEXT.md` differ, the photo counts. Photos
were only looked at in the browser (Wikimedia Commons); nothing from them is in the game or in the repository.

## Photos used, and what differs

For every line except Putrajaya the first look was at the small pictures of a Commons search page. Later in the work one full photo of each
line was opened to check the face (the file in bold). File names are written as on Commons.

| Line | Photos | What differs from the table in NEXT.md |
|---|---|---|
| Putrajaya (PY) | **`Putrajaya Line Hyundai Rotem train approaching Kentonmen station.jpg`** (face), **`Interior of MRT Putrajaya Line train set 48 20240121 114811.jpg`** (inside); also `MRT Putrajaya Line Train 1.jpg`, `MRT Putrajaya Line Train 2.jpg`, `Putrajaya Line Train Set 216.jpg`, `MRT Putrajaya Line 4-car train passing 16 Sierra at sunset (250430) 01.jpg`, `MRT Putrajaya Line Train (220724) 1.jpg`, `Train of the Putrajaya Line (230317-1935).jpg`, `MRT Putrajaya SSP Line Train 2022.jpg`, `The MRT Putrajaya Line Train With Its Rolling Stock.jpg`, `Interior of MRT Putrajaya Line train set 48 20240121 115029.jpg` | The table said "like Kajang". It is not: a red face, a black shield from the roof that ends in a round point, slanted black lamps, a red "duck bill", yellow doors, blue doors inside, glass screens, yellow poles, seats in two blues with yellow ones at both ends of every bench |
| Kajang (KG) | search page "Siemens Inspiro MRT Kajang Line train"; **`MRT Kajang Line Siemens Inspiro @ Kwasa Sentral 20230709 (53331133312).jpg`** | Silver-white with a red stripe and one in the colour of the line, dark doors, a boxy face with a black mask that is narrower at the bottom, slim upright lamps, a grey bumper with dark ends. Inside blue seats, a blue pole in the aisle that splits in two, blue loops |
| Kelana Jaya (KJ) | search page "Kelana Jaya Line LRT train Innovia"; **`Kelana Jaya Line LRT Train.jpg`** | A wide red crescent that rises to the right (not a thin swoosh), black panes that wrap round the corners, the number above the window, two lamps on each side. The line has two liveries; the older one is built |
| Ampang and Sri Petaling (AG, SP) | search pages "Ampang Line train", "Ampang Line LRT train CRRC Zhuzhou Kuala Lumpur", "... interior Sri Petaling"; **`LRT Ampang Line CSR Zhuzhou @ Miharja (2) 20230710 (53332009881).jpg`** | The red is a wide strip on both sides of a flat face, not a frame all round. A band with the way above the window, white lamps, a blue name bar. Inside grey seats, yellow-green single poles, no straps |
| Monorail (MR) | search pages "KL Monorail SCOMI train Kuala Lumpur", "KL Monorail interior seats inside train", "Monorail Kuala Lumpur interior"; **`KL Monorail Scomi trainset approaching Hang Tuah.jpg`** | White with red wedges at the joints (not stripes all over), the end cars red at the side, a white nose with a blue frame round the window, an arch under the nose for the beam, red stripes over the nose |
| Shah Alam (SA) | search pages "Shah Alam Line", "LRT3 train Shah Alam", "Shah Alam Line train interior" and a search with the Commons API; `Inside the crowded Rapid KL LRT Shah Alam Line CRRC Train (260704).jpg` (inside), `Passengers Boarding and Alighting the Newly Opened Shah Alam Line LRT at Bandar Utama Station.jpg` (outside) | Silver-grey, not white. A long smooth nose, one wide black window under an orange display, curved lamps at the sides, a blue lit strip along the ceiling |
| KLIA Transit (KT) | search pages "KLIA Ekspres Transit Siemens Desiro train", "KLIA Transit train" (small pictures only) | The table was right: a tall black visor that leans back, purple seats in long rows, warm lamps. The seats in rows that face the front are not built (see below) |

## Round 2: the shapes of the faces (second message of the lead)

The lead said that six of seven faces had the same fault: the black part was always a rounded box, but real trains are told apart by its
shape. Every black part is now a `poly` (straight edges) with the numbers of the lead (`[z, y]` in metres, right half, mirrored; by eye
from the photos, and where my own eye differed from the numbers, the eye counted, see "Where I differ"). Photos looked at in this round (full
size, in the browser only): `MRT Kajang Line Siemens Inspiro @ Pusat Bandar Damansara 20230709 (53332349319).jpg`, `Rapid KL LRT Shah Alam
Line CRRC Trainset 305 at Stadium Shah Alam LRT Station (260704) 02.jpg`, `LRT Kelana Jaya Line INNOVIA ART 200 @ Taman Jaya 20230709
(53332009586).jpg`, `Ampang LRT train for Ampang Line & Sri Petaling Line.png`, `SCOMI Sutra for Rapid Rail.jpg`, `KLIAtransit at KLIA.jpg`.

- **A hole in the nose (KLIA Transit, beside the right lamp, z -0.71, y 1.91).** In `nose()` a skin triangle was marked "covered" (not drawn)
  when a painted area only touched it with one edge. Now it is marked only if all three corners are inside
  (`[0, 1, 2].every((k) => poly.some((w) => w[k] > 1 - 1e-9))`). **New test** "a nose has no holes": it lays the triangles of a nose over a grid of
  2 cm cells (as seen from the front) and fails if a cell inside the outline of the skin has no triangle. Without the fix it failed (41
  cells of KLIA Transit at the near level); with it every kind has none, at all three levels.
- **Kajang (KG):** a black shield with eight corners (six sides up to the roof), dark grey above the window, a window with slanted sides, black
  below it; the lamps are slanted white bars inside the lower edges of the shield (no ovals), the number in orange below. The white chin
  sticks out (a `bulge`, 0.14 m); the cheeks are blue-grey and go round both corners.
- **Shah Alam (SA):** a shield that is straight at the sides and narrow at the bottom, the lamps along its slanted lower edges (outside the black),
  a display 1.25 m wide with a small orange lamp in each upper corner. The body is darker and warmer (steel, `0xb7b4ae`), the lowest 0.35 m
  sticks out like a lip (a `bulge`).
- **Kelana Jaya (KJ, older set):** a window that is wide at the top and narrow at the bottom, in a silver frame; black three-cornered side windows
  round the corners, so the white posts between make a V; the red is a broad brush stroke in two pieces (in the colour of the line, as
  before); one black housing with two warm lamps on each side; a black hole of 1.4 m for the coupler; blue only at the lowest edge; the number above the window (round 3: printed in black bars, with a small red lamp in each upper corner; the photos show no box).
- **Ampang and Sri Petaling (AG):** black up to the roof, a lighter band for the destination and a small red lamp in each upper corner; a white
  lamp and a red lamp on the white panel; two black buffers that stick out (bulges with their own colour: `color` in a bulge is new); a red
  corner band with a waist that runs on along the roof edge; a black window of 0.9 m in the side of the cab (`cab`).
- **Monorail (MR):** a window of 2.6 by 1.25 m with only a thin blue line under it, a white chin with slanted black almonds (lamps) at its outer
  corners, a black opening of 1.5 m under it and the beam arch below with white legs on both sides; three red stripes over the nose and four
  metres back along the roof of an end car (`roofStripes` is new). The nose leans back more (see below).
- **KLIA Transit (KT):** a black visor that is narrower at the bottom with white cheeks of 0.4 m, glass at 2.25 to 3.3 m, orange text at 2.05 m,
  the lamps in pairs, a coupler hole of only 0.9 m, **and the purple stripe round the visor** (the photo `KLIAtransit at KLIA.jpg` shows it, with
  the stripe running back along the roof edge; built in round 3, see below). The nose leans back at about 45 degrees from 1.5 m up
  (`c [0, 1.3]`, `lean 0.6`, found by fitting `skinOf()` to the profile of the photo; the Monorail got the same kind of fit).

**Where I differ from the lead's numbers:** (1) the red brush stroke of Kelana Jaya starts under the corner of the window that is on the **left of the
train** (seen from the front it is on the right), because that is what the photo shows; the numbers had it on the other side. (2) The lower
outer corner of the Kajang lamp bar is 0.76 m, not 0.78 m, so that it stays inside the shield.

**Inside:**

- Ceilings are smooth now (`KIND.paint` instead of the cloudy `KIND.plain`) and pale grey or white; only KLIA Transit stays warm (see "Ceilings").
- The ends of the benches differ (`screens` has three kinds, `tall` is new): clear glass with a bent pole in Putrajaya, Kajang (yellow pole) and Shah
  Alam (steel pole); a tall white moulded shield with a bar that follows its curved edge in Ampang; low dark grey bench ends in Kelana Jaya, where
  the seats are red and the loops black; green-tinted glass in KLIA Transit, with high seat backs and a headrest on every seat. The Monorail keeps the
  white boxes. The seats keep their places and the way stays free (`seatsOf()` did not change; `tests/riding.test.js` and `tests/crowd.test.js` pass).

**Not built from the lead's list in round 2:** the red of the sides of the Monorail that begins behind the cab door in a long curve; the blue line of Ampang that
climbs in an S behind the cab. (The purple stripe along the roof edge of KLIA Transit was built in round 3, the other two in round 4 below.)

## Round 3 (25 December 2026): the two small things that were left open

The lead's list for round 2 ended with "the stripe of the KLIA train along the edge of the roof and the black box above the window of the Kelana Jaya
train". Photos looked at, in the browser only (Commons, nothing downloaded): `KLIAtransit at KLIA.jpg`, `Kelana Jaya Line LRT Train.jpg`, `LRT Kelana Jaya
Line INNOVIA ART 200 @ Taman Jaya 20230709 (53332009586).jpg`.

- **KLIA Transit: the stripe along the roof edge.** In the photo the purple band starts at the top of the visor, goes round the shoulder of the nose
  and runs back along the shoulder of the roof over the whole train, about 0.3 m wide, above the windows. It is `roofLine: { color, from, to }`, a new key of a
  look in `cars.js` (heights 3.17 to 3.47 m, on the slanted wall between 3.03 m and the roof): one quad on each side of every car, at all three distances
  (4 triangles in a car), 8 numbers in the test. On the nose it goes on with one painted area (`mirror`) from the corner of the visor frame to the rim,
  so that stripe and frame make one band. The colour is the purple of the frame (0x8d3b94), not the colour of the line. Looked at in the studio from the
  front, from the side and from 40 m (level 2): the train reads as white with a purple line over it, as in the photo.
- **Kelana Jaya: the "black box" above the window.** The photos show **no box**. The number of the train (137 and 167 in the two photos) is printed in
  black straight on the white, and in each upper corner, beside the number, there is a small round lamp with a dark ring and a red lens. The old face had a
  black rounded box of 0.4 by 0.14 m there (the number of the train): that was the wrong part, so it is gone. `numberDecals('167', [0, 3.36], 0.2, colour)` in
  `cars.js` makes the number of bars in the shape of a seven-segment display (9 painted areas, `lod 0`: only near); the first digit has the largest z, so
  one reads it from the front. The two lamps are an `ellipse` pair with `mirror` (ring `lod 1`, lens glows a little, always red, not a head lamp).
- Cost (triangles of one car, near / plain / far, was in brackets): KJ end car 6,763 (6,618) / 1,412 (1,356) / 182 (182); KT end car 6,107 (6,057) / 1,270 (1,254) /
  224 (210), KT middle car 5,370 (5,366) / 1,038 (1,034) / 106 (102). The limits are 10,000 / 1,600 / 250: KT far is the nearest (224 of 250).
- Tests (2 new in `tests/trains.test.js`, now 11): the bars are thin, do not overlap, are 0.2 m high and read left to right; there are two lamps and no wide
  rounded box; the stripe has 8 corners on the slanted wall between the two heights, from one end of the car body to the other, at the three distances, and on
  the nose of an end car it goes on. Whole suite on the branch: 184 / 184, `npm run build` ok.
- The Monorail red and the Ampang S were still open after round 3: built in round 4 (next section).

## Round 4 (25 December 2026, afternoon): the two open points of the lead's list

The owner lifted the half-hour limit, so the two things that were left open are built. Photos (looked at, not copied): `SCOMI Sutra for Rapid Rail.jpg` and
`KL Monorail Scomi trainset approaching Hang Tuah.jpg` (Monorail), `Ampang LRT train for Ampang Line & Sri Petaling Line.png` (Ampang).

- **Monorail, end cars** (`look.cabWhite`, `look.skirtWave`): the panel between the first door and the nose is white (1 m, with its round window), the red begins
  behind it. Under the red, the skirt (below the sill, down to the lower edge of the body) is white, and the red goes down over it in a **long curve**: it reaches almost to
  the bottom at the cab end and rises (a smooth step, 10 strips, 5 on weak devices) to the sill at the joint, as on the end cars in the photos. The red lies
  6 mm out of the white skirt. The white panel and the curve are only drawn near and plain; far away the end car is red all over, as before. Middle cars did not
  change (white with the red wedges). From the platform side the skirt is hidden by the platform edge, as in the photos; you see it from the street.
- **Ampang and Sri Petaling, end cars** (`look.lineRise`, 0.5 m): the two lines along the side (blue and the colour of the line) start 0.5 m low on the panel next to the
  nose and climb in an S (smooth step, 8 strips, 4 on weak devices) to their usual height at the first door; behind it they run straight. Middle cars and the far form
  did not change.
- Cost (near / plain / far, end car, before in brackets): MR 5,475 (5,435) / 1,033 (1,013) / 205 (205); AG and SP 7,292 (7,236) / 1,412 (1,388) / 215 (215). Limits 10,000 /
  1,600 / 250.
- Tests (2 new in `tests/trains.test.js`, now 13): the panel next to the nose has no red; the red reaches below 0 m at the cab end and rises by more than 0.5 m to the
  joint, near and plain; far it is red down to the bottom; a middle car has no red below the sill. The blue line starts at least 0.45 m low next to the nose, only climbs
  towards the rear, runs straight behind the first door, and is straight on middle cars and far away. Whole suite on the branch: 186 / 186, `npm run build` ok.
- Looked at in the studio from the side that has no platform (the platform hides the skirt of the Monorail), by day. **Not looked at:** in the game at the real
  stations of the Monorail, at night, on "lowest", on a phone.
- Still **not built** (ideas): the red stripes over the roof of the Monorail nose are there; the thin red edge on the leading side of the red body (it is a straight
  line now, in the photos it leans back a little at the bottom); the blue line of Ampang starts at the nose, in the photos at the rear edge of the cab door.

**Two faults found by a fresh reader (25 December 2026, 15:00, mended in `travel.js` and `cars.js`):**

- **The wall behind the nose:** in the first and the last car people and the camera went past the new wall (`bulkhead()`, at `carLen / 2 - nose + 0.02`): up to 0.39 m on KLIA Transit for the person (Shah Alam 0.21, Kajang and Putrajaya 0.13, Kelana Jaya 0.07), 0.56 to 1.28 m for the camera. Now `ends()` stops the person at `carLen / 2 - nose - 0.45` (the desk in front of the wall is 0.3 m deep, and the body needs 0.15 m more) and the camera at `carLen / 2 - nose - 0.15`; a look without a wall of its own (`front()`) keeps the old numbers. Test: every kind, person and camera before the wall, the last door (at most 8.5 m from the middle) still reachable, the old numbers for a look without `face`.
- **Lamps from far away:** the lamps of Kelana Jaya (two) and of the Monorail (one) had `lod: 1`, so the far shape had none. Without it KJ is 228 and MR 239 triangles at 250 (end car, far). Test: every kind has at least 16 lamp points at all three distances, in a light colour (the shader makes them white in front and red behind).

## What was built

- `src/transit/cars.js`: `LOOKS` has one look for every kind of train. A look is plain data (colours, a few numbers, `face`). The list of
  what a look can say is in the comment above `LOOKS`. A kind that says nothing looks as before.
- `src/transit/noses.js`: the nose kit. A nose is one smooth skin; painted areas (black window, lamps, number) are cut out of the skin's own
  triangles, so they fit at every level of detail. `bulkhead()` is the wall inside the first car with the opening for the front window.
  Since the Putrajaya work it has two more things:
  - `taper`: a painted area given as rows `[height, half width]` from the top down, with round corners (`smooth` is how often they are cut).
    Painted areas have to be convex. `tests/trains.test.js` checks it.
  - `bulges`: pieces of the skin that stand out of the nose with a steep edge (the red bill of Putrajaya, the chin of Kajang, the lip of Shah Alam,
    the buffers of Ampang). `out` is how far, `q` how square, `color` another colour than the skin. A big bulge is cut finer than a small one.
- `dev/trains.html` and `dev/trains.js`: a studio, see below.
- `tests/trains.test.js`: 13 tests (every line has a look, no two look alike, the nose keeps the length of the car, every kind is built at
  three distances inside the triangle limits, an end car stays inside its outline, the lamps are white in front and red behind, painted
  areas are convex, tapers are in order, **a nose has no holes**).

## The studio (`dev/trains.html`)

One platform and one train of a line, many cameras, the light and the materials of the game, by day or at night.

```bash
npm run dev:still     # then open http://localhost:5180/dev/trains.html
```

In the console of the page:

- `studio.show({ line: 'PY', view: 'platform' })` draws one picture. Views: `platform close far side front roof inside across cab`.
  Add `hours: 19.6` for night, `level: 1` or `2` for the simple forms, `doors: 0` for closed doors.
- A camera of your own: `studio.show({ line: 'PY', cam: [50, 2, 0], aim: [45.2, 2, 0], fov: 46, w: 800, h: 600, doors: 0 })`. The train runs
  along +x, the nose of the front car is at the end of the train (45.2 m for Putrajaya). The platform is on the +z side.
- `studio.views('PY')` is the standard set of 13 views of a line. `studio.stats()` gives the triangles of every kind. `studio.buildMs` is the
  time to build all kinds.
- `studio.send(list, 'tag')` posts every picture to `http://127.0.0.1:5196/<tag>/<name>.jpg`. It needs a small server of your own that writes
  the body to that file (it is not in the repository). Without it use `show` and look at the page.

## Putrajaya (PY), Hyundai Rotem: face and inside

The lead sent numbers measured in the photo (heights above the rails). All are built:

- **The black shield** starts on the roof (the front edge of the roof is black too) and gets narrower down to a round point at 1.35 m:
  2.4 m wide at 3.95 m, 2.1 m at 2.4 m, 1.5 m at 1.85 m. Red is only beside and under it. It is one `taper`.
- **The lamps** are slanted black almonds (0.75 m by 0.28 m) in the red beside the shield, middle at 1.7 m high and 1.03 m from the middle,
  with the white light in the upper end.
- **The "duck bill"**: a red bumper that stands out 0.25 m in front, 1.9 m wide, from 0.5 m to 1.15 m, narrower at the top (a `bulge`).
  A dark strip under it.
- **White at both lower corners**: a slanted stripe from the side at 1.3 m down to the corner of the bill, with a small white mark for the number
  above it. The digits themselves are not drawn (they are different on every train).
- **The board** is wider (yellow and green on black). A **small slanted black window** in the side of the nose just behind the red
  (`cab` in the look; end cars only, not at the far level).
- **Inside:** the walls beside the seats are clear glass with a bent yellow pole (`screens`), no white panels. Every bench has a yellow seat
  at both ends (`bays`) and light and dark blue seats between them. The ceiling is a cool pale grey (see "Ceilings").

**Not built: the grey pole with three curved yellow bars in the middle of the car.** It would stand in the middle of the aisle. The way
through the car stays free (`tests/riding.test.js` and `tests/crowd.test.js` check it), but the player can walk through the line in the
middle of the aisle: `Ride.room(x, z)` in `travel.js` keeps the player only inside the width of the car and has no pole to stop them.
To build it, `room()` needs a small block (about 0.2 m round) at the middle of every bay between two doors, and the pole would be made in
`cars.js` at the same places. `travel.js` is not mine, so I left it out.

## Ceilings

A ceiling looks down at the warm ground, and the lamps are warm. By day a pale ceiling turned beige in every car (measured in the studio:
it showed 0.90 of its red, 0.85 of its green and 0.78 of its blue). `ceilPaint()` in `cars.js` makes the paint a little cooler, so
`ceil` in a look is the colour one sees. The blue cannot go over 255, so the brightest ceiling one can see is 199 in its strongest colour: a pale
grey, never white. In round 2 the lead found them still "cloudy beige": the ceilings were made of the cloudy kind of paint (`KIND.plain`).
They are `KIND.paint` now (smooth), and Putrajaya and Kajang got lighter colours, so that all but KLIA Transit are pale grey (the colours
one sees: about 195, 199, 200 for most). KLIA Transit is cream on purpose (the lead: only KLIA is warm). `ceilLit` (default 0.9, the walls
have 0.52) says how much of its own colour a ceiling shows. At night a ceiling is darker and a little bluer, still a grey.

## Line by line

Details that the photos gave. Where a line says "face", it is the nose with its painted areas.

### Putrajaya (PY)

Yellow doors, a red band over the windows, blue doors inside, yellow double poles, blue straps, a blue band in the floor at the doors, a grey
floor. Family `PY` is new; `KG` is the old `MRT` look (now Kajang only).

### Kajang (KG), Siemens Inspiro

Silver-white body with two thin stripes (red, and one in the colour of the line), dark doors, small separate windows (not one band), a
boxy face with one big black window and a mask that gets narrower at the bottom, slim lamps low at the corners (almost upright), a grey
bumper with dark ends and a small red sign of the line. Inside: blue seats, blue doors, yellow pole at each side of a door, a blue pole in the
aisle that splits in two at the top, blue loops (not triangles), a pale ceiling with a louvre in the middle, a map screen above the doors. Round 2: the
face is a black shield with flat faces and a white chin (see above); the benches end in clear glass with a yellow bent pole.

### Kelana Jaya (KJ), Innovia ART 200

The photos show more than one livery on the line (white with a red swoosh on the older sets, white with blue wedges round the window on
the newer 285/290 sets). The first kind follows the older set: a white round nose, one wide black window with the number of the train above
it, black panes that wrap round the corners, twin round lamps on each side, a wide crescent in the colour of the line that rises to the right
(rose-red here), a blue edge at the bottom, a blue stripe along the body. Inside: stainless steel poles and rails, navy seats with red ones at
the ends, thin red loops to hold on to, white walls, two grilles in the ceiling. The second kind (blue wedges) is built: see "The second kinds".
Round 2: the face has a window that is wide at the top, black three-cornered side windows (the V), a broad brush stroke; the seats are red
with low dark grey bench ends and black loops (the lead's message), no longer navy.

### Ampang and Sri Petaling (AG, SP), CRRC

A flat upright face, a big black window over a white panel with the name and the number of the train, a band with the way above the window
with a white lamp at each end, white lamps lower down, and the red is a wide strip on both sides of the face that goes on round the corner of
the cab (no red above the window). Thin blue stripe and one in the colour of the line along the body. Inside: white moulded walls, grey
seats, dark floor, poles and rails in yellow-green, single poles at the doors (the double poles are Putrajaya), and **no straps** (a hand rail
only). Both lines drive the same train; the colour of the line (orange on Ampang, maroon on Sri Petaling) shows in one stripe and in the map
above the doors. Round 2: black up to the roof, two black buffers, the red corner as a band with a waist, tall white shields at the ends of the
benches with a yellow bar.

### KL Monorail (MR), Scomi SUTRA

White cars with big red wedges at the joints of the cars (tall at the joint, thin where they stop), the two end cars red along the sides behind a white panel at the nose (and
red doors, the red going down over a white skirt in a long curve, round 4), a thin blue stripe over the windows, a short round nose, white with a wide black window in a blue frame, slim slanted lamps
under the corners of the window, a dark arch under the nose for the beam, the number in white above the window, a red stripe over the nose.
Windows are separate with dark frames and green-tinted glass. Inside: white moulded walls, **green seats with red ones at the ends**,
stainless poles, hangers in green (drawn as flat loops), dark floor. Round 2: a window of 2.6 m by 1.25 m, a white chin with black almonds, a black opening under it, red stripes over the roof. **Not built:** the white moulded pods in the middle of the aisle (wheel
housings with seats on them): they would stand in the middle, which `tests/riding.test.js` and `tests/crowd.test.js` keep free, and
`seatsOf()` may not change.

### Shah Alam (SA), LRT3

A **silver-grey** body (a little warm at the station Bandar Utama), a long smooth nose, one wide black window under a display with the way in
orange, curved lamps at both sides of the window, the name on the grey lower face, a dark blue stripe and one in the colour of the line under
the windows. Not drawn: the web address along the top of the side and the yellow-black marks at the door frames.

**Inside** (one photo; the Commons media search did not find it, the search API did): a silver ceiling with dark louvres, a **blue lit strip
along both edges of the ceiling**, thick stainless poles and rails, clear loop straps on stainless bars, white walls. The knob `cove` draws the
lit strip. No seat was to be seen: the seats keep their blue, and that is a guess. The window frames look lilac on the photo (not drawn). Round 2: a darker, warmer body, a shield with the lamps along its slanted edges, a lip at the bottom; clear glass with a steel pole at the bench ends.

### KLIA Transit (KT), Siemens Desiro

White, tall narrow dark windows in a row (drawn as narrow panes), a long wedge nose whose black visor leans back with a lighter window in it,
a display below it, the lamps low in the visor, a black bumper. A stripe in the colour of the line (teal) at the bottom. Inside: purple seats,
pale green-grey walls, two wide warm lamp panels, stainless poles, no straps. **Not the same as the photos:** the real seats stand in rows
that face the front, here they keep the places of the benches (the layout is fixed by `seatsOf()`). The newer kind with the oval black face
and a purple stripe is built: see "The second kinds". Round 2: the visor and the stripe round it, green-tinted glass, high seat backs with headrests.

## The nose and the length of the car

The lean and the bumps of a nose used to push its lower part out past the end of the car (0.06 m to 0.6 m, most for KLIA Transit). Now
`skinOf()` in `noses.js` presses the whole skin (the bulges too) back until its tip is at the end of the car. A train is not longer than
before, and platforms and buffer stops keep their places. `nose` in `LOOKS` has not changed for any kind (`travel.js` reads it), and
`layoutOf()` and `seatsOf()` give the same numbers as at the start for all lines (checked against the old code, and by
`tests/trains.test.js`).

## Numbers (triangles of one car: end car / middle car; limits 10,000 / 1,600 / 250)

Measured in the studio (`studio.stats()`), and checked by `tests/trains.test.js`. Before: 3,800 to 8,300 near, 840 to 1,410 plain, 90 to 170 far.

| kind | near | plain (22 to 120 m) | far |
|---|---|---|---|
| PY | 9,435 / 7,942 | 1,393 / 1,074 | 214 / 114 |
| KG | 9,914 / 8,420 | 1,528 / 1,204 | 197 / 122 |
| KJ | 6,763 / 5,002 | 1,412 / 986 | 182 / 106 |
| AG, SP | 7,292 / 5,194 | 1,412 / 1,026 | 215 / 106 |
| MR | 5,475 / 4,130 | 1,033 / 762 | 205 / 122 |
| SA | 7,919 / 6,380 | 1,439 / 1,172 | 186 / 106 |
| KT | 6,107 / 5,370 | 1,270 / 1,038 | 224 / 106 |

Kajang (near 9,914, plain 1,528) and Putrajaya (near 9,435) are close to the limit. The glass screens with their bent poles cost most in Kajang (about
360 triangles in an end car); whoever adds to these cars has to take something away. The first thing to cut is the number of sides of the poles (now 5).

How the limits are kept: the nose is cut into fewer rings at the plain and far levels, small painted areas have `lod` (they are left out
farther away), the plain form has single poles, no straps, one plate for each door leaf, and the far form is a box with the nose and a few
colours. No model of Blender is used (see below).

## Time to build all kinds at the start

All kinds are made in the workshop (a background thread), so the lesson does not wait for them. Seven kinds, each at three distances, end and
middle car (42 shapes):

| | before | now |
|---|---|---|
| In Node, the first run (like a worker) | 37 ms (6 kinds) | 84 ms (7 kinds, after round 2; 67 to 73 ms before it) |
| In Node, best of 15 warm runs | 20 ms | 43 ms (median 47 ms) |
| In the studio, main thread (`studio.buildMs`) | 27 ms, Mac idle | 46 ms at best (measured before round 2, other sessions were running; not measured again) |

So it costs about 40 to 45 ms more of work in the background, a part of it for the seventh kind (Putrajaya is now its own kind). Not measured on a
phone. `npm run check:devices` was **not measured** (six sessions share the Mac).

## Looking at the trains in the city

**Round 2 (25 December 2026, dev server, `?3d`):** the monorail at Bukit Bintang (MR6, raised, on its beam) by day (11:00) and at night (21:00); the Kelana
Jaya older set at Taman Jaya (KJ20, raised) by day and at night, two trains side by side; Kajang at Pasar Seni (KG16, under the ground) by day, face in the tunnel. All
three are known at once, by day and by night: the lamps shine in front, the V and the brush stroke of Kelana Jaya, the shield and the orange number of
Kajang, the red stripes over the Monorail. Nothing was wrong that needed a change, except that the blue name of the Monorail sat on the black opening: it is now
on the white chin. The studio sheet with all seven trains from the angle of the photos: `check-results/trains/r2/photo-sheet.jpg` (not in git).

Round 1:

Done on 25 December 2026 on the dev server of the session (`?3d`, "Start walking"), by day (11:00). Pictures are in `check-results/trains/`
(not in git).

| Line | Where | What was looked at |
|---|---|---|
| PY | Persiaran KLCC (PY21), under the ground, platform doors | the face in the tunnel, the platform with open doors, and from inside while the train ran (also at 21:00) |
| KG | Pasar Seni (KG16), under the ground | the face in the tunnel, the platform with open doors |
| KJ | KLCC (KJ10), under the ground | the face in the tunnel, the platform with open doors |
| AG | Masjid Jamek (AG7), viaduct | the face and a part of the side, seen from the platform |
| MR | Bukit Bintang (MR6), viaduct | the face and the side from the platform |
| SA | Bandar Utama (SA1), viaduct | the face and the side from the platform |
| KT | KL Sentral (KT1), under the ground | the face and the side from the platform |

What the city showed: every train is known by its face and colours; platform doors and train doors fit; in a tunnel the light is dim, so the
white bodies look grey and the red of Putrajaya looks dark red (the light of the tunnel, not the train). Nothing was wrong that needed a change.

To do the same (paste into the console after "Start walking"; wait 10 s after `visit`, and set the clock again before `look`, a train stands
for about 35 s):

```js
const tw = (st, u, v) => [st.x + st.tx * u - st.tz * v, st.z + st.tz * u + st.tx * v];   // u along the platform, v across it
const find = (code) => game.stations.list.find((s) => Object.values(s.st.codes).includes(code));
const edgeOf = (s, level) => s.edges.find((q) => q.platform === level && q.stops?.length) ?? s.edges.find((q) => q.stops?.length);
function geo(code, level = 0) { // where the train of a platform stands
  const s = find(code); game.stations.need(s);
  const e = edgeOf(s, level), st = s.st, stop = e.stops[0], line = game.network.lines[stop.l], o = {};
  game.trains.car(line, { d: stop.d, s: stop.s }, line.cars - 1, o); // the car at the nose
  const u = (x, z) => (x - st.x) * st.tx + (z - st.z) * st.tz, v = (x, z) => -(x - st.x) * st.tz + (z - st.z) * st.tx;
  const dir = Math.sign(Math.cos(o.turn) * st.tx + Math.sin(o.turn) * st.tz);
  return { s, e, st, stop, line, dir, nose: u(o.x, o.z) + dir * line.carLen / 2, track: v(o.x, o.z) };
}
async function visit(code, level = 0) { // stand on the platform, with a train that stands there with open doors
  const g = geo(code, level);
  game.still = false;
  if (g.s.kind === 'under') game.travel.placeBelow(g.s, level);
  else { Object.assign(game.travel, { room: null, inside: 0 }); game.world.underground = false; }
  const [x, z] = tw(g.st, g.nose - g.dir * 8, g.track - g.e.side * 3.9);
  game.player.place(x, g.e.y + 1.05, z, 0);
  game.time = 11 * 60; // 21 * 60 for night
  game.network.clock = g.stop.arrive + 12 - g.line.offset + g.line.loop * 4; // the clock decides where every train is
}
function look(code, [u, v, h], [lu, lv, lh], level = 0, fov = 55) { // a camera of your own, the game stands still
  const g = geo(code, level), c = game.camera, [x, z] = tw(g.st, u, v), [lx, lz] = tw(g.st, lu, lv);
  game.network.clock = g.stop.arrive + 14 - g.line.offset + g.line.loop * 6;
  game.still = true; c.position.set(x, g.e.y + h, z); c.rotation.order = 'YXZ'; c.lookAt(lx, g.e.y + lh, lz); c.fov = fov; c.updateProjectionMatrix();
  game.trains.update(c);
  for (let i = 0; i < 8; i++) game.render();
}
// await visit('PY21'); then after 10 s: the nose from 14 m away, in the tunnel:
// const g = geo('PY21'); look('PY21', [g.nose + g.dir * 14, g.track, 2.4], [g.nose, g.track, 2.4]);
// game.still = false goes on. Platform side: look('PY21', [g.nose - g.dir * 17, g.track - g.e.side * 3.9, 2.65], [g.nose - g.dir * 2, g.track, 1.9], 0, 62);
```

To ride: with the train standing, `game.travel.board(g.e, g.e.doors[Math.floor(g.e.doors.length / 2)])`, then `game.network.clock += 31` makes it leave.

## What was checked, and what was not

Checked:

- `npm test`: 182 pass, 0 fail (173 before, 9 new in `tests/trains.test.js`). `npm run build` passes.
- Pictures in the studio, one platform with a train of each line, 13 views for each (platform, close, front, side, the two simple forms,
  far, roof, inside, across, cab, night outside, night inside), before and after: `check-results/trains/all-lines.jpg` (not in git).
- Each face against a full photo: where the black part begins and ends, where the lamps are, what sticks out (Putrajaya, Kajang,
  Kelana Jaya, Ampang, Monorail). Shah Alam and KLIA Transit were checked against photos in the first round.
- All seven kinds in the city (see above): in a tunnel, on a viaduct, at a platform with platform doors, and from inside while a
  Putrajaya train ran.
- Plain and far forms keep the colours, so the line is known from afar (round 2: `check-results/trains/r2/levels.jpg`, all seven at the three levels).
- Round 2: the hole test fails on the old code and passes on the new; the new faces and the inside of every line in the studio
  (`check-results/trains/r2/`), three lines in the city by day and two by night.

Not checked:

- By night in the city (round 2): Kajang, Ampang, Shah Alam, KLIA Transit and Putrajaya (the studio has night views for every line). The inside
  while moving was only looked at for Putrajaya, and not again after round 2. Ampang, Shah Alam and KLIA Transit were not looked at in the city in round 2.
- A phone or an old device. No tests on the owner's phone, no Safari or Firefox.
- The speed of the picture in the city with the new trains (`check:devices`): **not measured**.
- Details that no photo showed: the seats of Shah Alam (blue is a guess), the colour of the floor of Shah Alam and KLIA Transit.

Not made:

- The pods in the middle of the aisle of the Monorail, the grey pole with three yellow bars of Putrajaya, and the rows of seats of KLIA
  Transit that face the front: `seatsOf()` may not change, and the player has no pole to stop them (see above).
- The digits of the train numbers, the web address on Shah Alam, the yellow-black marks at the doors of Shah Alam.
- Poles and straps for the avatar of B5: their places are not exported (the poles stand at the doors, the straps every `every` metres along
  the rails; ask if they are wanted).

## Why no Blender

Everything is made in code. The noses have to follow the car's outline exactly and carry the lamps that turn red at the back (`b.more`),
which the tool for Blender does not know. They also come at three levels of detail from the same numbers, and a nose has to be changed
many times to look right. In code a change is one reload in the studio, and the trains cost nothing to load at the start (no file, no
parser in the worker). `models/README.md` is unchanged.

## For the others

- New files outside the list of B6: `src/transit/noses.js` (needed by `cars.js`), `dev/trains.html`, `dev/trains.js` (the studio: only for
  developers, not in the build). The studio can be removed without changing the game; `noses.js` cannot.
- `familyOf()` has a new kind `PY`; `KG` is what was `MRT`. Anything that reads `line.family` keeps working (`travel.js` and the tests do).
- `ceil` in a look is now the colour one sees (see "Ceilings"). Anyone who adds a kind sets the colour they want.

## The second kinds (issue 41, 27 December 2026)

Every second train of a line (odd `k`, see `kindOf()` in `cars.js`) is the newer one: Kelana Jaya 29 of 58, KLIA Transit 2 of 5. A train is
`(line, k)` for its whole trip and back, so it keeps its kind. The real shares were not looked up.

| Kind | Look in `cars.js` | Built |
|---|---|---|
| Kelana Jaya, Innovia Metro 300 | `LOOKS.KJ300` | A flatter front, a black upright window, blue wedges round it |
| KLIA Transit, CRRC Equator | `LOOKS.KTE` | An oval black face with a purple line round it, which runs on along the roof edge |

A second kind is the first one with another `face`: same inside, doors, seats, straps and length of the nose. So `travel.js` and `crowd.js`
need not know the kind, and the middle cars are the same shape in the same list. `tests/trains-kinds.test.js` holds this. Give a second kind
another inside or nose length only together with those two files.

**No photo was looked at.** Only the words of the issue were known ("flatter front, blue edges", "oval black face, purple line"). To hold
against photos, all of this was chosen:

- **Metro 300:** the shape and size of the window (1.5 by 1.35 m, round corners); the wedges thin at the top and wide at the bottom, their blue
  (the blue of the first kind); a thin line under the window in the colour of the line in place of the red brush stroke; the number 285; the two
  lamp pairs, the coupler hole, the small red lamps and the blue lowest edge from the first kind; no blue on the sides of the cars; the inside.
- **Equator:** how big the oval is (2.05 by 2.15 m) and where; the oval window in its upper half; one slanted white lamp on each side; the orange
  text; the rounder nose, as long as the one of the first kind; the purple (the one of the first kind); the stripe along the roof edge and the
  teal stripe at the bottom; the inside; the number of cars.

**Cost.** Triangles of an end car, near / plain / far: KJ300 6,820 / 1,446 / 243, KTE 6,085 / 1,252 / 225 (middle cars as the first kind). Over
400 spots beside the tracks a picture draws on average 4.30 shapes of trains in place of 4.03 on "medium" (at most 17, before 16), and 2.50 in
place of 2.41 on "lowest". The shapes take 13.7 MB in place of 12 MB. Speed was not measured: the cloud has no graphics chip.

**Pictures.** `node scripts/look-train.mjs` (the newer kinds at KJ16 and KT4). In the studio: `studio.views('KJ', { kind: 'KJ300' })`,
`studio.show({ line: 'KT', kind: 'KTE', view: 'platform' })`, and `dev/trains.html?level=lowest`.
