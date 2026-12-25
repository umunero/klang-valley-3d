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

## What was built

- `src/transit/cars.js`: `LOOKS` has one look for every kind of train. A look is plain data (colours, a few numbers, `face`). The list of
  what a look can say is in the comment above `LOOKS`. A kind that says nothing looks as before.
- `src/transit/noses.js`: the nose kit. A nose is one smooth skin; painted areas (black window, lamps, number) are cut out of the skin's own
  triangles, so they fit at every level of detail. `bulkhead()` is the wall inside the first car with the opening for the front window.
  Since the Putrajaya work it has two more things:
  - `taper`: a painted area given as rows `[height, half width]` from the top down, with round corners (`smooth` is how often they are cut).
    Painted areas have to be convex. `tests/trains.test.js` checks it.
  - `bulges`: pieces of the skin that stand out of the nose with a steep edge (the red bill of Putrajaya). `out` is how far, `q` how square.
- `dev/trains.html` and `dev/trains.js`: a studio, see below.
- `tests/trains.test.js`: 8 tests (every line has a look, no two look alike, the nose keeps the length of the car, every kind is built at
  three distances inside the triangle limits, an end car stays inside its outline, the lamps are white in front and red behind, painted
  areas are convex, tapers are in order).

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
it showed 0.90 of its red, 0.85 of its green and 0.78 of its blue). `ceilPaint()` in `cars.js` now makes the paint a little cooler, so
`ceil` in a look is the colour one sees. The blue cannot go over 255, so the brightest ceiling one can see is 199 in its strongest colour: a pale
grey, never white. Putrajaya is a cool pale grey (183, 194, 200 in the studio). Kelana Jaya, Ampang, the Monorail and Shah Alam are neutral grey now,
Kajang is darker, KLIA Transit is still cream. `ceilLit` (default 0.9, the walls have 0.52) says how much of its own colour a ceiling shows.
At night a ceiling is darker and a little bluer (157, 167, 179 for Putrajaya), still a grey.

## Line by line

Details that the photos gave. Where a line says "face", it is the nose with its painted areas.

### Putrajaya (PY)

Yellow doors, a red band over the windows, blue doors inside, yellow double poles, blue straps, a blue band in the floor at the doors, a grey
floor. Family `PY` is new; `KG` is the old `MRT` look (now Kajang only).

### Kajang (KG), Siemens Inspiro

Silver-white body with two thin stripes (red, and one in the colour of the line), dark doors, small separate windows (not one band), a
boxy face with one big black window and a mask that gets narrower at the bottom, slim lamps low at the corners (almost upright), a grey
bumper with dark ends and a small red sign of the line. Inside: blue seats, blue doors, yellow pole at each side of a door, a blue pole in the
aisle that splits in two at the top, blue loops (not triangles), grey ceiling with a louvre in the middle, a map screen above the doors.

### Kelana Jaya (KJ), Innovia ART 200

The photos show more than one livery on the line (white with a red swoosh on the older sets, white with blue wedges round the window on
the newer 285/290 sets). The first kind follows the older set: a white round nose, one wide black window with the number of the train above
it, black panes that wrap round the corners, twin round lamps on each side, a wide crescent in the colour of the line that rises to the right
(rose-red here), a blue edge at the bottom, a blue stripe along the body. Inside: stainless steel poles and rails, navy seats with red ones at
the ends, thin red loops to hold on to, white walls, two grilles in the ceiling. The second kind (blue wedges) is left for later, as asked.

### Ampang and Sri Petaling (AG, SP), CRRC

A flat upright face, a big black window over a white panel with the name and the number of the train, a band with the way above the window
with a white lamp at each end, white lamps lower down, and the red is a wide strip on both sides of the face that goes on round the corner of
the cab (no red above the window). Thin blue stripe and one in the colour of the line along the body. Inside: white moulded walls, grey
seats, dark floor, poles and rails in yellow-green, single poles at the doors (the double poles are Putrajaya), and **no straps** (a hand rail
only). Both lines drive the same train; the colour of the line (orange on Ampang, maroon on Sri Petaling) shows in one stripe and in the map
above the doors.

### KL Monorail (MR), Scomi SUTRA

White cars with big red wedges at the joints of the cars (tall at the joint, thin where they stop), the two end cars red along the sides (and
red doors), a thin blue stripe over the windows, a short round nose, white with a wide black window in a blue frame, slim slanted lamps
under the corners of the window, a dark arch under the nose for the beam, the number in white above the window, a red stripe over the nose.
Windows are separate with dark frames and green-tinted glass. Inside: white moulded walls, **green seats with red ones at the ends**,
stainless poles, hangers in green (drawn as flat loops), dark floor. **Not built:** the white moulded pods in the middle of the aisle (wheel
housings with seats on them): they would stand in the middle, which `tests/riding.test.js` and `tests/crowd.test.js` keep free, and
`seatsOf()` may not change.

### Shah Alam (SA), LRT3

A **silver-grey** body (a little warm at the station Bandar Utama), a long smooth nose, one wide black window under a display with the way in
orange, curved lamps at both sides of the window, the name on the grey lower face, a dark blue stripe and one in the colour of the line under
the windows. Not drawn: the web address along the top of the side and the yellow-black marks at the door frames.

**Inside** (one photo; the Commons media search did not find it, the search API did): a silver ceiling with dark louvres, a **blue lit strip
along both edges of the ceiling**, thick stainless poles and rails, clear loop straps on stainless bars, white walls. The knob `cove` draws the
lit strip. No seat was to be seen: the seats keep their blue, and that is a guess. The window frames look lilac on the photo (not drawn).

### KLIA Transit (KT), Siemens Desiro

White, tall narrow dark windows in a row (drawn as narrow panes), a long wedge nose whose black visor leans back with a lighter window in it,
a display below it, the lamps low in the visor, a black bumper. A stripe in the colour of the line (teal) at the bottom. Inside: purple seats,
pale green-grey walls, two wide warm lamp panels, stainless poles, no straps. **Not the same as the photos:** the real seats stand in rows
that face the front, here they keep the places of the benches (the layout is fixed by `seatsOf()`). The newer kind with the oval black face
and a purple stripe is left for later, as asked.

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
| PY | 9,599 / 8,038 | 1,393 / 1,074 | 214 / 114 |
| KG | 9,517 / 8,004 | 1,529 / 1,204 | 243 / 122 |
| KJ | 6,158 / 5,002 | 1,261 / 986 | 225 / 106 |
| AG, SP | 6,363 / 4,570 | 1,364 / 1,026 | 221 / 106 |
| MR | 5,338 / 4,130 | 998 / 762 | 208 / 122 |
| SA | 7,266 / 5,964 | 1,387 / 1,172 | 193 / 106 |
| KT | 5,272 / 4,578 | 1,196 / 1,034 | 175 / 102 |

Kajang and Putrajaya are close to the limit (near and plain). Whoever adds to their noses has to take something away.

How the limits are kept: the nose is cut into fewer rings at the plain and far levels, small painted areas have `lod` (they are left out
farther away), the plain form has single poles, no straps, one plate for each door leaf, and the far form is a box with the nose and a few
colours. No model of Blender is used (see below).

## Time to build all kinds at the start

All kinds are made in the workshop (a background thread), so the lesson does not wait for them. Seven kinds, each at three distances, end and
middle car (42 shapes):

| | before | now |
|---|---|---|
| In Node, the first run (like a worker) | 37 ms (6 kinds) | 67 to 73 ms (7 kinds) |
| In Node, best of 15 warm runs | 20 ms | 38 to 39 ms |
| In the studio, main thread (`studio.buildMs`) | 27 ms, Mac idle | 46 ms at best (measured before the last changes, other sessions were running) |

So it costs about 35 ms more of work in the background, a part of it for the seventh kind (Putrajaya is now its own kind). Not measured on a
phone. `npm run check:devices` was **not measured** (six sessions share the Mac).

## Looking at the trains in the city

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

- `npm test`: 181 pass, 0 fail (173 before, 8 new in `tests/trains.test.js`). `npm run build` passes.
- Pictures in the studio, one platform with a train of each line, 13 views for each (platform, close, front, side, the two simple forms,
  far, roof, inside, across, cab, night outside, night inside), before and after: `check-results/trains/all-lines.jpg` (not in git).
- Each face against a full photo: where the black part begins and ends, where the lamps are, what sticks out (Putrajaya, Kajang,
  Kelana Jaya, Ampang, Monorail). Shah Alam and KLIA Transit were checked against photos in the first round.
- All seven kinds in the city (see above): in a tunnel, on a viaduct, at a platform with platform doors, and from inside while a
  Putrajaya train ran.
- Plain and far forms keep the colours, so the line is known from afar.

Not checked:

- By night in the city: the outsides on a viaduct (the studio has night views for every line), and a viaduct for Kajang, Kelana Jaya and
  Putrajaya (they were only seen in tunnels). The inside while moving was only looked at for Putrajaya.
- A phone or an old device. No tests on the owner's phone, no Safari or Firefox.
- The speed of the picture in the city with the new trains (`check:devices`): **not measured**.
- Details that no photo showed: the seats of Shah Alam (blue is a guess), the colour of the floor of Shah Alam and KLIA Transit.

Not made:

- The second kinds of Kelana Jaya (blue wedges) and KLIA Transit (CRRC Equator, oval black face), as the job says.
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
