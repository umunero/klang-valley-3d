# The trains (job 9b), notes of B6

One line after the other, each with its own commit. What the photos said where they differ from the table in `docs/NEXT.md`:
the photo counts. Photos were only looked at in the browser (Wikimedia Commons); nothing from them is in the game or in the repository.

## What was built

- `src/transit/cars.js`: `LOOKS` has one look for every kind of train. A look is plain data (colours, a few numbers, `face`). The list of
  what a look can say is in the comment above `LOOKS`. A kind that says nothing looks as before.
- `src/transit/noses.js`: the nose kit. A nose is one smooth skin; painted areas (black window, lamps, number) are cut out of the skin's own
  triangles, so they fit at every level of detail. `bulkhead()` is the wall inside the first car with the opening for the front window.
- `dev/trains.html` (port 5186 in `.claude/launch.json` of the session, not committed): a studio. One platform, one train of a line, many
  cameras: `studio.views('PY')`, `studio.send(views, 'after/PY')`, `studio.stats()`. `dev/trains-receiver.mjs` saves what the studio sends,
  `dev/trains-sheet.mjs` puts pictures on one sheet. Pictures go to `check-results/trains/` (not in git).

## Putrajaya (PY), Hyundai Rotem

Photo against table: the table had "like Kajang". The real train has a red face with a big black shield, a red band over the windows,
yellow doors, blue doors inside, yellow double poles, blue straps, seats in two blues with yellow priority seats at the ends, a blue band
in the floor at the doors. Done as in the photos. Family `PY` is new; `KG` is the old `MRT` look (now Kajang only).

## Kajang (KG), Siemens Inspiro

Photo against table: the table said blue/yellow lines. The real train: silver-white body with two thin stripes (red, and one in the colour of
the line), dark doors, small separate windows (not one band), a boxy face with one big black window, lamps low at the corners, a grey
bumper. Inside: blue seats, blue doors, yellow pole at each side of a door, a blue pole in the aisle that splits in two at the top, blue
loops (not triangles) to hold on to, grey ceiling with a louvre in the middle, a map screen above the doors.

## Kelana Jaya (KJ), Innovia ART 200

Photo against table: the table said a red/blue swoosh; the photos show more than one livery on the line (white with a red swoosh on the
older sets, white with blue wedges round the window on the newer 285/290 sets). The first kind follows the older set: a white round
nose, one wide black window with the number of the train above it, twin round lamps on each side, a swoosh across the face (drawn in the
colour of the line, so it is rose-red here), a blue edge at the bottom, a blue stripe along the body. Inside: stainless steel poles
and rails, navy seats with red ones at the ends, thin red loops to hold on to, white walls, two grilles in the ceiling.
The second kind (blue wedges) is left for later, as asked.

## Ampang and Sri Petaling (AG, SP), CRRC

Photo against table: the table said a thick red frame and yellow double poles. The photos show: a flat upright face, a big black window in the
upper part over a white panel with the name and the number of the train, white lamps above and red ones in the lower corners, and the red
is a wide strip on both sides of the face that goes on round the corner of the cab (no red above the window). Thin blue stripe and one in the
colour of the line along the body. Inside: white moulded walls, grey seats, dark floor, poles and rails in yellow-green, single poles at the
doors (the double poles are Putrajaya), and **no straps** (a hand rail only). Both lines drive the same train; the colour of the line
(orange on Ampang, maroon on Sri Petaling) shows in one stripe and in the map above the doors.

## KL Monorail (MR), Scomi SUTRA

Photo against table: the table said white with bold red and blue stripes over roof and nose. The photos show: white cars with big red
wedges at the joints of the cars (tall at the joint, thin where they stop), the two end cars red along the sides (and red doors), a thin
blue stripe over the windows, a short round nose, white with a wide black window in a blue frame, red lower part, small lamps, a number
board above the window, red stripes on the front of the roof. Windows are separate with dark frames and green-tinted glass. Inside:
white moulded walls, **green seats with red ones at the ends**, stainless poles, hangers in green (drawn as flat loops), dark floor. **Not built:**
the white moulded pods in the middle of the aisle (wheel housings with seats on them): they would stand in the middle, which
`tests/riding.test.js` and `tests/crowd.test.js` keep free, and `seatsOf()` may not change.

## Shah Alam (SA), LRT3

Photo against table: the table said white with a black face. The photos show a **silver-grey** body (a little warm at the station Bandar Utama), a
long sleek nose, one wide black window under a display with the way in orange, curved amber lamps at both sides of the window, the name
on the grey lower face, a dark blue stripe and one in the colour of the line under the windows. Not drawn: the web address along the top
of the side and the yellow-black marks at the door frames.

**Inside** (one photo, `Inside the crowded Rapid KL LRT Shah Alam Line CRRC Train (260704).jpg`; the Commons media search did not find it,
the search API did): a silver ceiling with dark louvres, a **blue lit strip along both edges of the ceiling**, thick stainless poles and
rails, clear loop straps on stainless bars, white walls. The new knob `cove` draws the lit strip. No seat was to be seen: the seats keep their
blue, and that is a guess. The window frames look lilac on the photo (not drawn).

## KLIA Transit (KT), Siemens Desiro

Photo against table: the table said a tall black window that leans back, purple seat rows, warm lamps: the photos agree. Outside: white, tall
narrow dark windows in a row (drawn as narrow panes), a long wedge nose whose black visor leans back with a lighter window in it, a
display below it, the lamps low in the visor, a black bumper. A stripe in the colour of the line (teal) at the bottom. Inside: purple
seats, pale green-grey walls, two wide warm lamp panels, stainless poles, no straps. **Not the same as the photos:** the real seats stand
in rows that face the front, here they keep the places of the benches (the layout is fixed by `seatsOf()`). The newer kind with the oval
black face and a purple stripe is left for later, as asked.

## Numbers (triangles of one car: end car / middle car; limits 10,000 / 1,600 / 250)

Measured with `studio.stats()`, in the studio (a car alone):

| kind | near | plain | far |
|---|---|---|---|
| PY | 8,604 / 7,526 | 1,289 / 1,074 | 223 / 114 |
| KG | 9,351 / 8,004 | 1,499 / 1,204 | 231 / 122 |

Time to build all kinds at the start (`studio.buildMs`, same machine, nothing else running): before 27 ms, now see the last section.
`npm run check:devices` was **not measured** (six sessions share the Mac).
