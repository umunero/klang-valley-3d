# The first Proton Saga: notes, 27 to 31 December 2026

The second real car in the game, after the [Kancil](kancil.md): the Proton Saga, the saloon with four doors. It is made in code, only its seats and its driver come from Blender. No model and no picture of
others is in it.

**There are two of it** since 29 December 2026. In the city drives the car of 1985. On the [page to check the cars](moving-cars.md#the-page-to-check-the-cars) stands the 1.5S of 1990, built after photos of one restored car, with everything that one finds in it: see [below](#the-car-of-1990-on-the-check-page).

**On the streets only in the jams**, since 28 December 2026: [roads.md](../roads.md#the-cars-in-the-3d-city). The other traffic is switched off (`cars` is 0 in `src/core/settings.js`), and the Saga is not in the lists `MIX` and `PARKED` of
`src/life/traffic.js`. How to bring a car in stands in the note of the Kancil.

Its number plates are blank, like [all of them](wira.md#number-plates) since 29 December 2026.

## Look at it

`npm run dev`, then open `/dev/studio.html?m=/dev/cars.js&name=saga` (`saga1` and `saga2`: the simpler forms). The page stays black until one writes into the console:

```js
await studio.look({ dist: 6, turn: 130, up: 1.4, aim: 0.7, fov: 40, hours: 15 })
```

Next to the Kancil and a car of today, with lamps and brakes, open `/dev/fleet.html` and write:

```js
test.set(['saga', 'kancil', 'sedan'].map((model, i) => ({ model, x: 0, z: (i - 1) * 2.6, color: 0x2f6284, lights: 1, brake: 1 })));
await test.look({ from: [7, 2, 4], to: [0, 0.7, 0], hours: 20 })
```

## Where it is

- `src/life/carshapes.js`, from "old cars of Malaysia" on: first what the old cars share, then the Kancil, the Saga and the Wira. `SAGA` is the table with all places, `sagaOutside`
  puts on lamps, plates, strips, handles and mirrors, `sagaSmall` what one only sees near by. `SAGA_COLORS` are the colours.
- `src/life/sagaparts.js` and what it loads: the car of 1990, see [its files](#its-files). Only the page to check the cars loads it.
- Triangles: 9,132 near, 778 in the middle, 144 far away. Near by up to 10,000 are allowed (`MOST_NEAR` in `tests/carlook.js`), further away
  no more than the heaviest of the other cars has: 778 and 144.
- **The front goes in** since 29 December 2026, near by, see [Openings in a front](moving-cars.md#openings-in-a-front): two slots on each side of the badge, a bar in the opening of the bumper and the radiator behind it, the indicators a little back in the paint. **Guessed:** how deep all this is.
- It took 5 kB (compressed), the Kancil 9 kB: most of what it needs is shared now. Only somebody who sees cars loads that, see `src/workshop/cars.js`.
- `tests/saga.test.js` checks size, wheels, lamps, number plates, the aerial, the lines around the doors, the bonnet and the boot, and what one sees at 85 places. The checks that all
  old cars have to pass are in `tests/carlook.js`. `tests/sagaparts.test.js`, `tests/sagaphotos.test.js`, `tests/sagadriver.test.js` and `tests/apart.test.js` are about the car of 1990.

## Sizes

| | In the game | Where from |
| --- | --- | --- |
| Length | 4.28 m | [auto-data.net](https://www.auto-data.net/en/proton-saga-i-1.3-i-75hp-8237). [Wikipedia](https://en.wikipedia.org/wiki/Proton_Saga_(first_generation)) says 4.311 m |
| Width | 1.635 m, over the strips on the doors | Wikipedia. auto-data.net says 1.655 m |
| Height | 1.36 m | both |
| Between the axles | 2.38 m | both |
| Tyres | 155/80 R13 | auto-data.net |

Where the pages differ, the photos decided. All other places were measured on seven photos of one car, a Saga 1.5S of 1985, with the sizes above as the ruler. It was seen from
all sides, so every place could be measured on two or three of them. The photos were only looked at, on Wikimedia Commons:

| What | Photo |
| --- | --- |
| to measure | `Proton Saga Sedan in Malaysia (4).jpg` to `(10).jpg` |
| to compare | `Proton Saga 1985.jpg`, `'85 Proton Saga in Kuala Lumpur.jpg`, `First generation Proton Saga, Kuala Lumpur.jpg`, `Proton Saga Sedan in Malaysia (1).jpg` and `(3).jpg` |

How exact: about 1 cm on the sides, 1 to 2 cm at the front and at the back. That car is old and stands 1.5 cm lower than a new one, the one in the game does not. Metres,
x forward from the middle of the car, y up, z to the side:

| What | Where |
| --- | --- |
| Axles, wheels | x 1.29 and −1.09, radius 0.289, rim 0.19 |
| Half the width | 0.805 at y 0.64, 0.75 at the lower edge of the windows, 0.50 at the edge of the roof |
| Head lamps | z 0.39 to 0.65, then the clear ones around the corner to x 1.83; y 0.60 to 0.72 |
| Panel between them | z up to 0.36, y 0.59 to 0.72; slots at y 0.605 to 0.625 and 0.63 to 0.65; badge z up to 0.045 |
| Front bumper | lamps z 0.455 to 0.61, y 0.44 to 0.485; black intake z up to 0.41, y 0.355 to 0.425; plate y 0.365 to 0.485 |
| Tail lamps | y 0.71 to 0.84; clear z 0.33 to 0.40, red to 0.635, amber around the corner to x −1.88; plate y 0.725 to 0.835 |
| Boot lid | from the rear window to y 0.84 |
| Black strip on the doors | x −1.85 to 1.02, y 0.59 to 0.69, higher at the back |
| Handles | x −0.98 to −0.84 and −0.10 to 0.05, y 0.75 to 0.86 |
| Mirrors | x 0.565, y 0.922, z 0.845 |
| Petrol flap, left side only | x −1.28, y 0.82 |

These are the places of the car in the city. The car of 1990 begins with the same body, but its bonnet, its boot lid, its bumpers, its lamps, the frames of its doors and its wheel arches are its own: see [below](#checked-once-more).

## The car of 1990 on the check page

29 December 2026. The owner looked at the first inside, engine and boot and wrote: "too block?", "i mean very 'block'", "do it properly", "The saga had u refer" with a link, then "The engine part try follow" and "if able to show a disassembly mode is better".
The link is [an article of paultan.org](https://paultan.org/2023/06/28/1990-proton-saga-1-5s-by-dream-street-restoration-a-year-and-a-half-long-project-for-the-og-national-car/) of 28 June 2023 with many photos: a **Saga 1.5S of 1990, taken apart and built anew by Dream Street Restoration**. The Saga on the page follows these photos now, piece by piece. They were
only looked at and measured. None is in the repository, and nothing on the car is a picture.

**Heavy, but only there:** 449,940 triangles, about 6,700 of them are its driver. The limit is 450,000 for this car only (`OWN` in `tests/movingcar.test.js`). The city never loads it.

| What | What it is now |
| --- | --- |
| Outside | A bonnet that is raised in the middle, a boot lid with a round edge, lamps in front and behind with real depth, a round lip around each front wheel, a fold along the sides, bumpers with a black strip and its joints, the strip along the doors, door frames of one piece, handles of chrome, covers on the wheels with 33 slots, the grille with its frame of wire, three ribs from the head lamps to the front wheels with a small lamp between them, gutters, the aerial on the front edge of the roof, square mirrors in the colour of the car, long wipers. Below: mud flaps, exhaust, axles, oil pan |
| Driver | A man of 1.66 m in a polo shirt, from Blender: `models/saga-driver.py`. His hands are at the wheel, his feet at the pedals, and he wears the belt. Without him the belt hangs at its pillar |
| Engine | The 1.5 litre one with its carburettor: round air filter with its pipe, black cover of the valves, leads, belts, hoses, radiator with its fan, battery, bottles, tubes. Each thing stands where the photo shows it |
| Inside | Brown dashboard with round corners, four dials, heater, radio, vents; the wheel with two spokes; the box between the seats with the gear lever and the switches of the front windows; doors with padded cloth, the rear ones with a crank for the window; brown belts, also on the rear bench; a black roof with visors, grips and a lamp; a slim mirror |
| Seats | Two cloths with seams and piping. The soft parts come from Blender: `models/saga-seat.py` and `models/saga-bench.py` |
| Boot | The lid is two sheets. The inner one has four sunk fields, ribs with 30 long holes, black mats, rubber stops, the lock with its cable. Two bent arms carry it, a coil spring helps on each side. Around the opening lies a thick round rubber. Black felt at the sides, a thin mat with wrinkles on the floor |

### Checked once more

30 December 2026. The Saga was in `main`, and the owner chose "Check Saga first". So all of it was laid beside eight photos again: four corners, both ends, the right side and one on the road.
For each photo a program found where the camera stood, this time for **all eight at once with one and the same car**. That is right to about a centimetre.

| What was wrong | What it is now |
| --- | --- |
| **It stood too high:** the books say 1.36 m, on the photos the roof is 1.32 m above the road | The body sits 3.9 cm lower, with its nose half a degree down, and the tyres are flat where they touch the road (`STANCE`) |
| **The bonnet was too flat,** up to 3 cm too low in the middle of its length | Raised in the middle with a crease on each side, a round lip in front, nozzles for the water, and a rod that stands as steep as on the photo |
| The front bumper was one round bar, the lamps were flat | The bumper has its edges, its strip with beads and its opening with the radiator. The lamps have a glass with ribs, a silver frame, a bowl and a bulb |
| The boot lid had a sharp edge, the rear lamps were painted | A round edge. The lamps lie in black frames, with ribs, reflectors and a dark bowl behind the clear part. Between them the plate field lies 4 cm deep |
| Around the doors ran one line that no Saga has | The frame of the window is one piece with the door, as pressed. Handles of chrome lie in their frames, the mirrors sit on black plates |
| **The sides were too flat.** The light line above the black strip was only painted light | It is a sharp fold with a hollow below it, and the lower half of the doors is up to 1.7 cm further out. Above the belt the pillars and windows are bowed, up to 2 cm further out below the roof |
| The black strip along the doors lay 1 cm too low and was too light. The one of the front bumper ran down to the rear by 1.4 cm | Measured anew, nearly black. The one in front is level |
| **The arch of the front wheel** was 2 cm too low and had a flat edge | Measured anew. The paint bulges out like a round lip, 3 cm at its edge. The wing above it is narrower, with a round shoulder |
| The windows had round corners, the gap behind the rear door had two bends | Nearly square corners, with a bright line at the edge of the rubber. The gap is one round line |
| **Between the head lamp and the front wheel** lay thin bars on black | Three ribs on grey paint, up to the edge of the arch. In front one sees grey metal in the shade between them. The small lamp sits 12 mm higher. The top of the bumper is level now, 4 mm lower in front and 6 mm higher at the side |
| The indicators in front stood out of the bumper on thick rubber and were yellow | They lie in their hollows: deep orange, with ribs and a dark rim. The tubes of the radiator behind the grille stand upright |
| **Tyres, brake drums and rims were built inside out.** They lay in their own shadow, so the tyres were too dark | Turned round. A test looks at it |
| Past the tyres one saw the rear bench, the carpet of the boot and the engine | The wheel houses are closed. A test looks into all four |
| With open doors the pillar between them showed its black lining | It follows the curve of the doors |
| The head rests were too high and too narrow, the red buttons of the belts too bright | Measured anew |
| **The driver was made of boxes** and had no lower legs | A person, see above |
| **The paint had too little light and dark.** On the photo the door above its strip is 18 times as bright as below it, here it was 3 times | Now it is 9 to 10 times. The metal in the paint throws more sun back. The yard is as grey as asphalt, no longer light like sand: it lit the car from below. Paint and chrome no longer mirror houses that are not there. The flakes are finer: from very near they were squares. This holds for all 15 cars on the page |
| Black strips were rows of light dashes from some metres away, indicators were yellow | Even and dark, amber |
| **A front tyre came through the wing** when one braked hard in a bend. That was new, because the car stands lower. The Rusa had it before | Stops hold the body up (`room` in `CarMotion`), and a test drives all 15 cars like that |

`tests/sagaphotos.test.js` holds what was compared: what lies above what in front, behind and beside the small lamp, where the windows and the handles are, the fold, the pillars, the lip around the front wheel, how round the edges are.

### Checked a second time

30 December 2026, "Check the Saga first". Meanwhile the owner wrote: "roof also had issue ya", "inner roof", "back seat door, should had hand roll window" and "wiper size also had issue". This time the **light** was measured as well: the same fields on the photo and on our picture from the same place, how bright each of them is.

| What was wrong | What it is now |
| --- | --- |
| **The roof** was up to 8 mm too low, its rear edge 3 cm too far back, and it had few points | Measured anew, with a net of its own (`sagatop.js`). Both end windows lie in black rubber. A thin matt line of light runs along its front and its rear edge only. The wide pillar behind is a flat panel with a tight fold beside the glass, and behind the rear door lies a dark channel |
| **The inner roof** was light grey | Lining, covers of the pillars, sun visors and grips are black, the lamp has a white glass. The lining ends 8 mm below the paint |
| **The rear doors had no crank** | Each has one, and it turns 3.5 times while the window goes down. The front windows have motors, with two switches between the seats |
| **The wipers** were thin sticks with a short arm | Blades of 49 cm, arms of 34 and 38 cm. They lie low on the glass, as on the photo. The glass is bowed: on its way the arm goes up and down with it and the blade turns on its pin |
| The mirrors on the doors were round and those of the car in the city | Square boxes, 166 × 117 mm, in the colour of the car on a black foot, turned to the driver by 17 and 26 degrees. They fold |
| **The rear lamps glowed** although they were off | No light of their own any more. Every field was laid flat from the photos and measured. The yellow spot in the amber part is daylight on its reflector. The white part is the reversing lamp: it is lit while the car goes back |
| The front lamps were a light grey field | The bowl is worked out like a mirror: it shows the sky, a dark cap stands before the bulb, the ribs are uneven. As bright as on two photos, to a tenth. Only the indicators are a little too bright from straight ahead |
| **The engine stood 4 to 19 cm too far back,** and half of its cast pieces were black | The camera of that photo was worked out anew. Engine, air filter, springs, radiator, battery and bottles stand at their places, to about a centimetre. The black pieces had carried their place instead of their shade. New: ribs, clamps, leads and hoses that all begin and end at something, the bulkhead with its plates, the bar in front, spots of welding |
| Below the car lay the flat floor of the car in the city. It hid the silencer and the mud flaps | The whole silencer, the rear axle, the pipe, both mud flaps. Below the front: a beam, two gold bolts, the double pipe, the oil pan, the arms of the wheels, each at a place that was seen in two photos |
| **Stripes in the glass,** and grey and pink patches in the side windows | The panes were drawn in the wrong order, now the far ones come first. The light around the sun had got the colour of the sky far away from it. How blue and how clear each pane is was measured on the photos |
| The bonnet mirrored the sky behind the windscreen | It mirrors the windscreen, and the boot lid the rear window. This holds for all 15 cars on the page |
| The cloths were a sum of dots | One twill with a thread every 0.9 mm, as measured on the photo laid flat: the dark one changes its side every 16 threads, with thin pale, brown and blue lines. From further away it becomes rows, then an even cloth |
| Vinyl mirrored the windows as sharply as plastic, and the cabin was too bright in the sun | Vinyl shows them as wide soft spots, only black plastic sharply. Through shut windows less light comes in now |
| The rear bench had no belts, the wheel no cover | Three belts with their buckles on the bench, a blue plate on the wheel (without a name) |
| Tyres and wheel covers had little detail | Three grooves and fine cuts in the tread, bright silver covers with a wide ring. The rubber is even and dark |
| **A dark groove ran along the rear wing** beside the boot lid | The round edge ended upright, but the side leans in there. Now it ends in the plane of the side, and a test looks at it |
| The yard was a grey field without anything around it | Trees stand around it, made in code (`dev/trees.js`). Paint, glass and chrome mirror them. The sun stands on the side from which one looks. This holds for all 15 cars |

**How near it is now.** Of 45 fields on five photos 25 are as bright as on the photo to a third, the front lamps to a tenth, windscreen, rear window and the windows seen from the side to a fifth. Further off are narrow fields at an edge, windows seen at a slant (up to 1.5 times too bright or too dark),
the lower part of the doors on one photo from behind (2.6 times too bright) and the rear bumper seen from straight behind (half as bright).

**No setting of the glass fits all photos.** They were taken through a filter that takes away a part of the mirrored light, and it was turned in another way each time: on one the bonnet is dark and the windscreen clear, on the other one it is the other way round.

`tests/sagaouterroof.test.js`, `sagainner`, `sagawipers`, `sagamirrors`, `sagalamps`, `sagafront`, `sagacloth` and `sagaengine` hold what was measured.

### Doors, petrol flap, and all that the driver moves

30 December 2026. The owner sent two pictures, the end of an open door and the open petrol flap, with the words "this two need fix", and wrote while that was done: "and the odo meter also, and gear in should show what speed is it", "and hand brake etc animation", "and left light indicator, head light, wiper".
More photos of [the same article](https://paultan.org/2023/06/23/proton-saga-1-5s-1990-restorasi-penuh-oleh-dream-street-restoration-kenangan-lalu-mengusik-jiwa/) show the ends of the doors, the petrol flap, the foot well and the instruments, so nearly all of this could be measured.

| What was wrong | What it is now |
| --- | --- |
| **The end of an open door** was a stack of flat bands, each with its own shade | A pressed sheet: the outer skin folded over by about 1 cm, round edges, the latch in its hollow, rubber stops, screws. The board of the lining stands off it with an edge of its own. On the body the wide painted frame, one thick seal that goes around the opening, the hinges, the gold striker and the cable to the rear door |
| **The petrol flap** was a hole with twelve corners, with a dark ring and a dark cap | A round hole with a rolled edge, a deep bowl behind it, neck and cap, and the flap with a folded rim, a stiffener with its catch, the arm on which it swings and the label |
| **The line behind the rear window**, which the second picture shows too, had hard corners and two steps | A round line: a black bead that goes around the corner of the window and up along the frame, beside it a hair of paint, then a dark channel, then the body, as on the photo of the petrol flap. The rubber around the window has round bends, and a grey bar above the strip is gone |
| **From the seats** one saw the bare back of the paint in three places, since the ends of the doors are new: under the seal at the foot of the pillar, and through two slits in the board of the front door | The painted sheet goes on under the seal to the plate on the sill, and the pieces of the board overlap |
| **The instruments** were a picture, the odometer stood still | Needles and drums are pieces of their own. The odometer has six drums, the trip meter four: each one takes the last step of the one behind it. They begin where they stand on the photo, 001019 and 145.1 km. The lamps for the hand brake, an open door, battery, oil and both indicators light up when they should |
| **The gear stick did not move** | It goes through the gate into each of five gears and back, with its rubber bellows. The engine turns as fast as the gear asks for, and the needles show it. On the page: the row R, N, 1 to 5 under "Engine and gears", and in words in the picture, like "Gear 3 · 50 km/h · 2,450 r/min" |
| **Hand brake, pedals and the levers at the wheel** did not move, the pedals were three boxes | The hand brake is up while the car is parked and goes down before it pulls away. The driver's feet push the clutch and the gas. The lever on the right turns with the indicators, and its end with the head lights; the one on the left goes with the wipers |
| **Behind the wheel** stood a plain box with two sticks | The cover of the steering column after four photos: a round collar, a seam, a slot on each side for its lever, the small signs above the right one, a groove, a broad body on the right with the lock, the end cut off at a slant. The key hangs in the lock with ring, chain and a tag of brass. The padding of the dashboard has a gap for the column |
| **The wheel** was 38 cm wide and too near | 40 cm from edge to edge, 2.7 cm lower and 6.5 cm further from the driver. The driver holds it at nine and three o'clock |
| The frame of the instruments and the door handles inside were too dark | They were wound the wrong way and took their light from behind. A moulded piece (`pebble`) now works out from its profile which way it looks |
| The foot well was a guess | Three rubber pads with ribs, their arms, the panel below the dashboard with its two lids, the loudspeaker behind holes, the push button at the door, the handle for the bonnet, long mats with a red seam that go up under the pedals, and a heel pad |

**Which lever does what** stands on the photo: indicators and head lights right, wipers left, as in Japan.

**Below the car** ("the bottom part cannot show right, no sample for you to write the 3d right?"): two photos show a little of its rear end, and that was compared again: silencer, holder, pipe and mud flaps are right. For the rest a photo of such a car on a lift is needed.

**How the column was measured.** Two photos from the right, one from the driver's eye and one small one of the whole dashboard. For the first two a program looked for the camera from places of the dashboard, and the size came from the radio, which is known. Both then say the same to 1 or 2 mm: the seam, the slots,
the lock and the slanted end. All numbers stand in `sagalevers.js` and `sagacolumn.js`, counted from the middle of the rim: how far behind it, to the right, up.
Beside the wheel the instruments are 7 to 12 % wider here than on the photos, and the middle part with vents, heater and radio stands 4 to 8 cm too far to the driver. That is still open.

`tests/sagaopen.test.js` looks at the open doors, the petrol filler and the line behind the rear window, and from the seats for daylight, `tests/carhands.test.js` tries gears, needles, counters and levers, `tests/sagacolumn.test.js` that the wheel turns freely and both levers stay in their slots, `tests/sagaparts.test.js` where the numbers of the dials stand,
`tests/shaping.test.js` that no piece of a letter turns its back and that moulded pieces look the right way.

### The hooks that hold the doors

31 December 2026. The owner wrote only "the door hook?". That was taken for the loop on the pillar that holds a shut door, and the lock in the door into which it goes. Both were there, but too plain and in the wrong place.

| What was wrong | What it is now |
| --- | --- |
| **The hook** hung a little in the air and looked to the side. The one behind the rear door leaned the wrong way and looked out of the car | It sits flat on the sheet and looks ahead, the rear one ahead and up. An oval plate of yellow zinc, pale in the middle and golden at the rim, two dark screws with a cross, a black loop with golden collars at its feet |
| **The lock** in the edge of the door was a dark slot | A slot with rolled edges and its screws, behind it a block of cream and amber plastic, two black jaws and a brown plate. The groove between them is worked out from the place of the loop, so one always fits the other |
| **The open rear door** stood about 7 cm too far forward and hid the hook | It turns around the pins of its hinges, and the hook is free |
| **The hinges** were small boxes | On the pillar a plate with two bolts, a rib and two arms, on the door a box with its bolt, the pin between them. Those of the front door are not seen on any photo, they are like the rear ones |
| **The strap** that stops an open door ended in the air | A bracket with an upright pin holds it, and it goes through a slit into the wall of the door |
| **The pillar** was almost flat | Its pressed shape: a ridge, a hollow beside it, the bend over the wheel, and at its foot a raised box with a black rubber stop |
| **At the edge of the doors** a crack of up to 1.4 mm was open between the paint and the sheet that is folded in, as a row of light dots | The sheet takes over the corners of the paint: `ring.corners` in `carparts.js` |
| **From very near at the edge of an open door**: the ends of three strips came through the folded sheet as light dots, the dark lining of the window as black patches | The strips end just in the paint (`skin` in `moulding()`, `shaping.js`), and the lining stops where the sheet lies before it (`COVER` in `sagaedge.js`). There the sheet goes up through the lining: without that one sees the back of the paint from the seats |
| **The foot of the window frame** was made of hard flat triangles, and behind the rear door the seal ended as a black wedge | The sheet goes over into the frame in one smooth band, as on the photos (`sheets()` in `sagaedge.js`). The seal runs out below the round one (`tube()` in `sagadoors.js`) |

**Where to see it.** A hook of 6 cm is hard to find on a phone. So the page has three buttons under "Open and move": "See the door hook", "Rear door hook" and "Door lock". Each one opens its door and goes close (`dev/places.js`). With a door open one can look at a place beside the car, that is why `dev/yard.js` lets the eye go there.

**How it was measured.** Two photos show the pillar between the doors from two sides. So a place that one sees on both has a depth, and hook, hinges, cable and the lines of the sheet could be measured in all three directions. The hook behind the rear door is on one photo only, there its distance follows from the sheet.

`tests/sagahinges.test.js` looks whether both hooks sit on the sheet, whether each loop goes into its lock without touching anything on the way, whether something of the hinges or from inside a door comes out through the paint, and whether one sees the rear hook when the door is open. `tests/sagaopen.test.js` looks whether something comes through the folded sheet, and `tests/carfacts.test.js` whether the three buttons lead to the hooks and the lock.

### Checked a third time

31 December 2026: "Check the Saga first". The whole car was laid beside the photos once more, and what one sees first was repaired.

| What was wrong | What it is now |
| --- | --- |
| **It drove 50 km/h and not more:** a number that all 15 cars of the page share, made for driving around the yard | The Saga has a real engine now (`LIMITS` in `carmotion.js`): with the key W it gets to 100 km/h in 12.4 s and up to 166 km/h, through all five gears. "Top speed" does the same on the spot. The other 14 cars are as slow as before: their numbers are not looked up yet |
| **The gears** had guessed ratios | [The real ones](#what-the-web-says-about-the-real-car). A tap on a gear shows an easy speed for it: 19, 33, 50, 68 and 83 km/h |
| **The tyres** were 155 mm wide, as on the car of 1985 | 176 mm, as in the lists and on two photos. The rear ones stood 2 cm too far out on each side, the front ones 1 cm. The silver covers lay 2 cm too deep (`TRACK` and `PROUD` in `sagawheels.js`). The tread is finer |
| **The cloth and the vinyl** were too light and too brown, the grain of the vinyl looked like worms | Every colour was measured again on six photos: two sorts of grey cloth, the darker one with its fine check of rust and blue, vinyl almost black, with a fine grain like leather. The shine follows the windows |
| **The trees** seen from the seats were too dark | From inside one sees them as bright as on the photos |
| **The mirrors** showed a made-up picture ("mirror reflect had issue") | Each of the three is drawn as a small picture of its own, with the car and the yard behind it (`carmirrors.js`), 1024 × 624 dots for all three. A mirror that is seen in another one, and a very small one, still shows the simple picture |
| **The boot** was built after one photo | After three: rubber with its fold, painted sheets at the sides, arms that go through a slot, springs, the lock with its hook, felt, the mat with its wrinkles, two rails, the shelf from below, the loudspeakers on it |
| **The rear bench** was too narrow above and ended in the wrong line beside the doors | Its outline is measured in two photos, with its seams, the felt over the wheel and the three buckles. The belts lie on the cloth or hang free as on the photos |
| **The front seats** were flat at their sides | Brown covers with their levers, the lid over the hinge, head rests with their posts, a softer weave |
| **The rubber around the doors** was a black band | A round tube with a thin lip, and behind it a padded edge, black beside the windows and brown below them (`sagarubber.js`), the plate on the sill, and a second flat rubber beside the windows |
| **The pillar between the doors** had a knee and a step | One painted sheet from the sill to the roof, bowed as on two photos |
| **The dashboard** ended in a flat board, its middle leaned too far to the driver, the instruments were too wide | New from Blender (`models/saga-dash.py`), with its ends, its joints and the two thin fins; the wheel too (`models/saga-wheel.py`) |
| **The boards of the doors:** arm rests like bars, flat strips of felt below | New arm rests, handles, pins of the locks, the lamp of the lock; the strip below has a long pile |
| **Below the windows** lay one plain round roll | After four photos: a narrow ledge beside the glass, a groove, and a cushion that stands out most 7 cm further down. In front it runs on straight beside the dashboard |
| **The light on the vinyl** began only high above the trees, and the side windows had sharp edges in it: cloudy patches on the lid of the glove box, white arm rests at an open door | The pad, the wheel and the doors shine as on the photos, the lid is even, arm rests and ledges have a soft sheen. Measured on the photo of the front: pad, lid, top of the wheel and door are within 10 %, the upper edge of the lid is 28 % lighter |
| **Between the seats:** a plain box, a hand brake like a stick | The console with its tray, vents and switches, the boot of the gear lever with its folds, the hand brake with its cover, mats with a sewn edge |
| **With a door open** it stayed as dark inside as with all shut | Light comes in there, most at the door that stands open |
| **Vinyl and plastic** looked like cracked leather from near | A finer and softer grain. Plastic with a satin shine, rubber without any grain |
| **From high above** both big windows were bright blue and violet | One looks through dark glass onto the shelf and the seats. At eye level nothing changed: eight views were compared dot by dot |

**How the lines around the doors were measured.** One photo does not tell how deep a line lies, and seen from the side a wrong depth moves it sideways: the pillar had its knee from that. So the rubber beside it was read in two photos at once, at 18 heights. To read it, the photo was laid straight along the line, with a scale beside it: by eye, in a picture made smaller,
the same places had been wrong by up to 16 dots. The two photos agree to a few millimetres. The cameras of both lie 5 mm further back and 8 mm further out than the car says, half of that was taken out.

### What the web says about the real car

31 December 2026. The owner asked "ask, top speed 50km/h?" and "check online source for this saga model, waht engine, what speed, what details, all find out". The two articles of paultan.org were read, of all other pages only what a search showed of them. Nothing here comes from Proton itself. The page shows the list under "About the real car" (`real` in `dev/carfacts.js`).

| | What is written | Where | Here |
| --- | --- | --- | --- |
| Engine | 4G15 "Megavalve", 1,468 cc (75.5 × 82 mm), 4 cylinders, 12 valves, carburettor | [paultan.org](https://paultan.org/2023/06/28/1990-proton-saga-1-5s-by-dream-street-restoration-a-year-and-a-half-long-project-for-the-og-national-car/), [workshop manual](https://www.manualslib.com/manual/598866/Mitsubishi-4g1-Series.html) | built like that |
| Power and pull | 90 PS at 6,000 turns a minute, 126 Nm at 3,000. A British list says 87. The older engine with 8 valves: 75 PS | [auto-data.net](https://www.auto-data.net/en/proton-saga-i-1.5-i-90hp-8238), [Parkers](https://www.parkers.co.uk/proton/mpi/hatchback-1989/15-gl-emerald-5d/specs/), [Automobile Catalog](https://www.automobile-catalog.com/car/1990/2878520/proton_1_5_saloon.html) | `LIMITS` in `src/life/carmotion.js` |
| Top speed | 166 km/h, automatic 143. The older engine: 156 | auto-data.net, Automobile Catalog | 166 km/h |
| 0 to 100 km/h | 13.1 s with the older engine. For the newer one nothing was found | Automobile Catalog | 12.4 s |
| Gears | 3.363, 1.947, 1.285, 0.939, 0.777, back 3.083 | [Mycarforum](https://www.mycarforum.com/forums/topic/713746-proton-technical-information/), [Engine Simulator](https://catalog.engine-sim.parts/parts/2252) | the same (`src/life/carhands.js`) |
| Last pair of wheels in the gearbox | **not sure:** 4.02 for a Lancer, 4.03 for an Iswara of 1995, 4.322 in a forum | [Goo-net](https://www.goo-net-exchange.com/catalog/MITSUBISHI__LANCER/4005485), [VinDecoderz](https://www.vindecoderz.com/EN/Proton/Saga/1995/Iswara%201.5%20MT/specs-features/39626), [Lowyat](https://forum.lowyat.net/topic/1947262) | 4.02: with it the engine turns about 5,000 times at 166 km/h |
| Tyres | 175/70 R13 on rims 5 inches wide | auto-data.net, [Tirewheelguide](https://tirewheelguide.com/sizes/proton/saga/1991/) | 176 mm wide, measured on two photos |
| Weight | 925 to 990 kg, each list another number | Automobile Catalog, auto-data.net | not used |
| Petrol tank | 45 litres | auto-data.net | not used |
| New in 1990 | On 12 August: 12 valves, another grille, a black strip all around the bumpers, new colours, full wheel covers for the 1.5S | [Carlist](https://www.carlist.my/news/evolution-of-the-proton-saga-the-35-year-old-journey-79610/79610/), [Wikipedia](https://en.wikipedia.org/wiki/Proton_Saga_(first_generation)) | built like that |
| Not found | what the S in 1.5S stands for, a road test of the 1.5S, the colours of its cloth by name | | |

**Not as it left the factory** (paultan.org): doors, bonnet and boot lid are from the later Saga LMST, roof and glass are new, the mirrors come from a Mitsubishi Lancer Fiore, the belts on the rear bench and their panels from an Iswara. The steering got hydraulic help, the engine was bored out, the radio is a new one behind the old lid.

### Taken apart

The button "Take it apart" on the page: "Whole car" for all 15 cars, "Engine" for this one, in 25 parts. A slider says how far, a tap on a part or its number names it and paints it yellow. Which parts there are stands in `LOOSE` in `src/life/carparts.js`, where each one goes in `src/life/apart.js`.

### What the workshop had changed

| On the photos | Here |
| --- | --- |
| Black roof lining, belts on the rear bench with the panels of a later Iswara, square mirrors of a Mitsubishi Lancer Fiore in the colour of the car | they are here since the second check: the owner compares with these photos |
| A new radio in the glove box, mats with letters, a third brake lamp | left out |
| Red clamp on the battery, gold bolts, tank for the oil of the steering, new radiator and bottles | they are here: the owner wanted the engine like on the photo |
| Names on the car, the wheel, the dials, the radio and the plates | left out, like on all cars |

### Guessed

- **The front seats:** the lower end of their backs, with its seams.
- **The doors:** the rear end of the posts below the arm rests.
- **The boot:** what lies below its mat, its back wall, and the pins around which the arms turn. How far the lid opens (64 degrees) and its arms were measured.
- **The inside of the engine** (pistons, camshaft, clutch), the brakes, and what lies below the car further in than one sees from in front and from behind are how such a car is built, made without a photo.
- **What the things below the front are for:** their places are measured, their names are not known for sure.
- **Under the bonnet:** heights and undersides (there is one photo, from above), what lies behind the engine, the lower ends of the pipes, some colours of the leads.
- **The cranks:** 3.5 turns, and which way round. Their place, their length and their knob are from a photo.
- **The gears:** their ratios are [known](#what-the-web-says-about-the-real-car), but not for sure the last pair of wheels behind them. With 4.02 the car goes 7.8, 13.4, 20.4, 27.9 and 33.7 km/h at 1,000 turns a minute, back 8.5. With 4.322 it would be 7 % less in each. How long a change takes, and when the next gear comes.
- **How far things go:** the pedals, the gear stick, the hand brake and the levers at the wheel.
- **The rubber around the doors:** along the roof and in front of the rear door. No photo shows it there, so it is made like the rest.
- **The dashboard:** how far its ends stand out. Two photos do not agree, it is a compromise.
- **The mirrors on the doors:** how strongly they are bent (a ball of 1.4 m).
- **What holds things:** the arms of the pedals behind the panel, and the shaft of the steering wheel with its joint and its rubber boot at the floor.
- **The steering column:** its left side (it mirrors the right one, without the body of the lock), its underside, and how deep the lock sits.
- **The petrol filler:** the cap from in front (round, with a bar to turn it) and the depth of the bowl. The photo shows it from the side.
- **The pillar in front:** what is behind the hinges of the front door.
- **The wipers and mirrors:** how far the arms turn (70 degrees), how deep the right axle sits, the back of the foot of a mirror.
- **The inner roof:** the shape of the grips and of the lamp. No seams are drawn.
- **The rear lamps:** the small fields in the front lamps and how uneven their ribs are.
- **The driver:** nobody of the photos. Only how he sits was looked at.
- **Not known:** whether the black felt in the boot and the mats in its lid were there from the start. Readers of the article say that handles, mirrors and the bars of the grille were not painted when the car was new, and that a third brake lamp came only in 1991. That was not checked. The third brake lamp is left out here.

### Its files

All in `src/life/`. Nothing else than `carparts.js` loads `sagaparts.js`, a test looks after that.

| File | What |
| --- | --- |
| `sagaparts.js` | puts all together, and the ribs below the bonnet |
| `sagaskin.js` | the outside: how the car stands, the grille, the wheel houses. It loads the next eight and `sagaflap.js` |
| `sagabonnet.js`, `sagabumper.js`, `sagalamps.js`, `sagasides.js`, `sagatail.js` | the bonnet, the front bumper, the front lamps, the frames, strips and handles of the doors, and all at the back |
| `sagatop.js`, `sagawheels.js`, `sagabelow.js` | the roof with the frames of both end windows, the wheels, and what one sees below the car |
| `outsidepaint.js` | rubber and the silver of the wheel covers |
| `sagaengine.js` | the engine. It loads `sagabay.js` (the room around it), `sagatanks.js` (radiator, battery, bottles, brake), `sagaleads.js` (hoses, leads, pipes) and `sagametal.js` (what all this is made of, screws and clamps) |
| `sagaboot.js` | the boot and its lid from the inside |
| `sagaedge.js`, `sagaframe.js`, `sagarubber.js` | the ends of the open doors with the tables of their lines, the body around them, and the rubber and the padded edge around each opening |
| `sagahinges.js` | what holds the doors and what they shut into: the hooks, the locks, the hinges, the straps, the cables |
| `sagaflap.js` | the petrol flap and what is behind it |
| `sagalevers.js`, `carhands.js` | what turns inside and around what; and when: gears, pedals, needles, counters. `carhands.js` runs for all 15 cars, but only this one has the levers |
| `sagacabin.js` | floor, pillars, belts, pedals. It loads `sagaroof.js` (the inner roof), `sagamirrors.js`, `sagawipers.js`, `sagadash.js` (with `sagadials.js`, the instruments, and `sagacolumn.js`, the cover behind the wheel with the lock and both levers), `sagaconsole.js`, `sagadoors.js`, `sagacranks.js`, `sagabelts.js` (those of the rear bench), `sagaseats.js`, `sagacovers.js` (the covers and levers at the sides of the front seats) and `sagadriver.js` |
| `carmirrors.js` | the pictures in the three mirrors. `sagamirrors.js` says where they are and how they are bent |
| `sagalight.js` | how much light gets to each place inside. It knows the seats, the dashboard and the console as boxes: whoever moves one moves its box too |
| `cabinpaint.js` | the surfaces: webbing, cloth, felt, vinyl, hard plastic, lacquer, raw metal, skin with its face, and what the mirror inside shows. See [car-paint.md](car-paint.md#cloth-felt-and-lacquer) |
| `shaping.js` | tools for round shapes. They know nothing of the Saga, so the next car can use them |

### How a photo was measured

Every photo got a camera of its own: from places that are known (wheels, lamps, both ends of what is the same on the left and on the right) a small program found where it stood and how it looked. Then the page takes a picture from the same place, and both
are laid beside each other. That is the check: an outline that is right lies on the photo. For the lid, the places that were marked fit to about 3 dots, on a photo 2,352 dots wide.

**One photo alone can lie.** On the photo from the side the bonnet seemed 2 cm too high: the camera was wrong, not the car. With all eight photos at once it was the other way round, the bonnet was too flat.

What helped most after that:

- **Outlines from the front and from behind.** They show curves that no photo from the side shows: how far the doors bulge, how the pillars are bowed.
- **A line that one sees in the light may be a fold.** Look along the car at the gap between the doors: the gap draws the curve of the side.
- **How wide a bulge is** one sees with lines of equal distance laid over the photo.
- **Lay the photo flat.** A small program takes a strip of the car's own surface and asks for every millimetre of it where it lies on the photo. Photo and model are then two flat strips, one above the other, and heights can be read to a millimetre or two. So the ribs beside the front wheel were measured.
- **List what is first seen from its back.** A program looked at the car from many sides and wrote down every piece whose back came first. That found the wheels that were inside out and the slits beside them.

### Learned on the way

- **What is mirrored makes a car real.** A yard without trees gives paint without pictures in it, and that looks like plastic.
- **Measure the light, too.** The eye gets used to a picture, a number for each field does not.
- **Look where the time goes.** Half of what it took to build this car was one small sum, the light inside (`sagalight.js`), asked for 40,000 times. With flat lists it is eleven times as fast, to the last digit the same.
- **Turn the car while you look.** The windows were right on every photo, and pink when one stood a step further to the side.
- **A round edge has to end in the plane of what comes next.** If it turns further, there is a groove, and paint shows it as a dark streak.
- **A line that is seen from the side** moves by as much as its depth is wrong. Two photos at once, or no number.
- **A place that is seen in two photos** has a depth. Two lines of sight that miss each other by 7 mm or less were taken as one place.
- **What makes a thing look like a box** is not that it has few triangles. It is an edge without a radius, a light that is the same everywhere, and a seam that is painted. So: round every edge that a finger could touch, work out the light for each corner, and give
  a seam a groove.
- **A round edge must not go further in than its smallest corner is round**, or it folds over itself.
- **A piece that is wound the wrong way** is drawn all the same, but it lies in its own shadow. When something is too dark without a reason, look at that first. Looking around from the driver's eye and listing every piece that is first seen from its back found the frame of the instruments and four door handles.
- **How big a thing is, one photo does not say.** The wheel fitted with 38 cm on one of them. Beside things of known size on others it is 40.
- **What lies on a surface** needs 0.4 to 1 mm of room below it. **What is sunk** needs a real hole in the surface.
- **Neighbours share the same corners.** If one of them has a point where the other has none, single light dots shine through.
- **A thin strip of car paint, and a thin shiny bead of rubber, are rows of light dots** from two metres away. The paint becomes `SHADED`, the rubber matt like felt.
- **What moves has to be tried on its way**, not only open and shut: the arms of the boot lid went through the sheets beside them. A test follows them now. Whoever sets a car lower has to look at its tyres again.
- **Paint can only be compared under the same sun.** Turn the car until the sun comes from the side from which it comes on the photo, then measure above and below.
- **`spline`** swings too far where its points lie very unevenly.
- **A flat piece is drawn as a fan from its first corner.** If another corner goes inwards, one part of the fan turns its back: that corner has to be the first.
- **Light that is worked out for a box** goes wrong where a thin sheet stands before it. Ask first which places can be seen at all: painted metal behind the new carpet came through beside the brake pedal.
- **A long straight edge on a bent side** is cut away: the program that cuts the side into triangles leaves out places that lie on one line, and the paint takes the short way, up to 1 cm below its own edge. `bowed` in `sagasides.js` tells it that they do not lie on one line, as for the post between the doors.
- **Send rays from the seats in all directions.** Not one may leave the car, or meet the paint from behind. This found in seconds what pictures had not shown.
- **Look at the whole car again, with its doors shut,** after work on a small thing inside. Hinges and rubber looked right from near, and their corners came out through the paint of the rear door.
- **What has to fit should be worked out from the other piece,** not measured twice: the groove of the lock from the loop, the end of the strap from the slit in the door.
- **What lies close behind the paint and is seen exactly from its edge** comes through as a row of dark dots. So the inner sheet of a bonnet, a lid, a flap or a door that is shut is not drawn, see `HIDDEN` in `movingcar.js`.
- A light lining shows what a dark one hides: around the open doors its rim lay on the same line as the paint or came 0.7 mm through it, as a row of light dots. It ends 2 mm earlier now, and the seal covers
  the panel above the windows by 3 mm. A test looks along these edges.
- The driver has to see the dials between the spokes. A test looks at them from his eye.
- Pictures made without a graphics chip have single light and dark dots on the paint and at edges that are not in the car. Chrome's own drawing program (SwiftShader) makes them. With the second one (Mesa: start
  Chrome with a screen and `--use-gl=angle --use-angle=gl`) they are gone. What both show is a fault of the car.

### Weak spots that are known

- What was measured is less than 1.5 cm beside the photos.
- The gap between the rear wing and the bumper is 8 mm wide, on the photo 2 to 3 mm.
- The edge of the bonnet between its top and its side is crisper on the photo. Its rear edge is a thin line about 3 cm in front of the gap of the door.
- In the sun the grey ground between the ribs beside the front wheel is lighter than on the photo.
- **Roof:** the line between the doors has small steps from near by, faint dashes lie about 5 cm inside its edges, the foot of the aerial is a little shorter than on the photo.
- **Wipers and mirrors:** the tips of the blades are a few millimetres off, two black caps of the axles can be seen, a painted strip of about 3 cm beside the glass of the mirror is narrower on the photo.
- **Lamps:** the dark cap in the front lamp has a clearer outline than on the photo, the fine grid in the indicators breaks into dashes from some distances.
- **Engine room:** the gearbox is lighter than on the photo, battery and water tank are darker, both bottles on the right stand 1 to 3 cm further in. With the bonnet half open it was not looked at.
- **Inside:** the rings around the vents are lighter than on the photo, the right side of the wheel is darker. The sides and backs of the front seats have less gloss than on the photos. In the sun the pad of the dashboard has a slightly ragged lip at its slot: that is the edge of the shadow. The sign for the heated rear window is about 1 cm too far right. Not looked at: the gear lever in all its places, and the hand brake let down, from near.
- **Doors:** on two photos the roll of the front door bends down 1 to 2 cm earlier at its front corner than on the one it was measured on. With the door open its ledge is darker than on the photos. The line behind the rear window has steps of less than 1 mm at its upper end, a slightly crumpled corner of the front door beside the mirror. The inner side of the rear door lies 2 to 3 cm too deep beside its lock. Not built: a pressed wedge at the foot of the pillar between the doors, beside the rubber stop.
- **Driver:** his shoes have no sole and no laces.
- **Boot:** no umbrella and no letters pressed into the sheet. A few light streaks on the painted corner beside the fold of the rubber.
- **Mirrors:** how much time their three pictures take on a real phone is not measured.
- **Below:** the room behind the rear bumper is darker than on the photo, the beam below the radiator lighter. Small rods in the opening of the front bumper are not built.
- The car is 1.625 m wide over its strips, the books say 1.635 m.
- Never seen on a real phone, and not with a real graphics chip. Drawn by the processor (640 × 400) a picture of it takes 285 ms, before the second check 205 ms. One of the Viva takes 80 ms instead of 64: trees, glass and light cost that. The page shows this car 4.6 s after its start, before 3.5 s.

## The inside, the engine and the boot

In the city one sees the inside through the windows, so it is in the near shape: `sagaInside` in `carshapes.js`. A car with `inside` in its table has an inside of its own, `lining` is the colour of its roof and pillars. It is brown, with a slanted dashboard and
a wheel with two spokes. Engine and boot are not in the city.

29 December 2026. The owner looked at this car on the page, wrote down six faults and said "do the saga first". The other 14 cars wait until the owner likes this one. What they still have of these faults (measured on
29 December 2026): a second black layer behind both number plates, and the older, duller rims, on all 14; on the Wira the aerial also begins 17 mm above the roof.

| What the owner wrote | What it was | What was done, in the city too where it can be seen there |
| --- | --- | --- |
| "car plate why had angle? and i saw had double layer?" | each plate lay in a black frame a little bigger than itself and leaned | one thin sheet: in front upright on two blocks of rubber, at the back flat on the black panel (`sheet` in `outsideOf()`). Its edges have no shine, or they are rows of light dots |
| "the engine part, not very realistic" | the same few boxes as in every car | an engine of its own, then the one of 1990 |
| "the radio wire is not connected to the car" | the aerial began 1.4 cm over the roof | a foot of rubber that sits in the roof, and a thinner rod in two pieces |
| "the tyre rim make it more metalic" | flat rings with stripes for slots | a turned rim with a rolled edge and a deep ring, and slots that really go through it. Bright silver paint, `K.steel` |
| "the boot inside need check more photo" | a black box with a red case and a bag | a boot of its own, then the one of 1990 |
| "the interior need redo" | grey boxes | an inside of its own, then the one of 1990 |

## Not like the real one

- **Left out on purpose:** the names "Proton" and "Saga", and the moon and star in the badge (no logos). The badge is a rhombus of chrome with a blue field.
- **Guessed:** what stands [above](#guessed) for the car of 1990. For the one in the city the numbers of the colours and how common each one is: white, blue, bronze and blue-green were seen on photos.
- **A little different in the city:** the lip below the front bumper is about 1 cm hollower on the real car. It has no strip in its bumpers, and its wheel arches have corners.
- **Not built:** the Saga with the hatch at the back, and the later ones (Iswara) with other lamps and bumpers.

## Changed for the Kancil on the way

- What both cars need is one set of functions now, and each car is a table: see the comments above `frameOf`, `panelsOf` and `bumpersOf`.
- The sides are a little rounder, most of all in the simpler forms: of two ways to cut the side into triangles, `outer()` takes the one that lies further out.
- The Kancil has a floor now. Before, one looked through it from below.

## Repaired on 28 December 2026

- **The dark lines** were half as wide on 6 m of them, see the note of the [Wira](wira.md#repaired-on-the-way).
- To pay for it in triangles, the window of the front door lost a point at x 0.602, y 1.017 (its edge moves by about 2 mm). The edge of the bonnet at x 1.55 is 0.3 mm lower and the wing is
  cut at x 1.26, where the bonnet has a point, not at 1.25: both left very thin pieces. The limit near by was 5,114 then.

## The next car

The third one is built: see [the Wira](wira.md).

Measure it on photos, write the places into a test like `tests/saga.test.js`, then a table like `SAGA`. Best are several photos of the same car from all sides: the axles, the
number plates and the width give the ruler, and every place that is seen on two photos can be checked.

For doors, windows, bonnet and boot that open, the table needs one more line: see [cars with moving parts](moving-cars.md#a-new-car).
