# The first Proton Saga: notes, 27 to 29 December 2026

The second real car in the game, after the [Kancil](kancil.md): the Proton Saga of 1985, the saloon with four doors. It is made in code. No model and no picture of others is
in it.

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
- `src/life/sagaparts.js`: what one only sees with a door, the bonnet or the boot open, see [below](#the-inside-the-engine-and-the-boot). Only the page to check the cars loads it.
- Triangles: 9,132 near, 778 in the middle, 144 far away. Near by up to 10,000 are allowed (`MOST_NEAR` in `tests/carlook.js`), further away
  no more than the heaviest of the other cars has: 778 and 144. With everything that moves 21,878, the limit is 22,000 for this car only (`OWN` in `tests/movingcar.test.js`).
- **The front goes in** since 29 December 2026, near by and in the form with moving parts, see [Openings in a front](moving-cars.md#openings-in-a-front): two slots on each side of the badge, a bar in the opening of the bumper and the radiator behind it, the indicators a little back in the paint. **Guessed:** how deep all this is.
- It took 5 kB (compressed), the Kancil 9 kB: most of what it needs is shared now. Only somebody who sees cars loads that, see `src/workshop/cars.js`.
- `tests/saga.test.js` checks size, wheels, lamps, number plates, the aerial, the lines around the doors, the bonnet and the boot, and what one sees at 85 places. The checks that all
  old cars have to pass are in `tests/carlook.js`. `tests/sagaparts.test.js` looks under the bonnet, into the boot and at the dials.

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

## The inside, the engine and the boot

29 December 2026. The owner looked at this car on the [page to check the cars](moving-cars.md#the-page-to-check-the-cars), wrote down six faults and said "do the saga first". The other 14 cars wait until the owner likes this one. What they still have of these faults (measured on
29 December 2026): a second black layer behind both number plates, and the older, duller rims, on all 14; on the Wira the aerial also begins 17 mm above the roof.

| What the owner wrote | What it was | Now |
| --- | --- | --- |
| "car plate why had angle? and i saw had double layer?" | each plate lay in a black frame a little bigger than itself and leaned | one thin sheet: in front upright on two blocks of rubber, at the back flat on the black panel (`sheet` in `outsideOf()`). Its edges have no shine, or they are rows of light dots |
| "the engine part, not very realistic" | the same few boxes as in every car | an engine of its own: round air cleaner with its snout, cover of the valves, distributor with its leads, shield over the exhaust, alternator with its belt, brake, battery, bottles, springs, cables. The inner side of the bonnet is painted sheet with a frame |
| "the radio wire is not connected to the car" | the aerial began 1.4 cm over the roof | a foot of rubber that sits in the roof, and a thinner rod in two pieces |
| "the tyre rim make it more metalic" | flat rings with stripes for slots | a turned rim with a rolled edge and a deep ring, and slots that really go through it. Bright silver paint, `K.steel` |
| "the boot inside need check more photo" | a black box with a red case and a bag | painted sheet with the boxes over the wheels, a ribbed mat, the board behind the seat, the arms and springs of the lid, the lock |
| "the interior need redo" | grey boxes | a padded brown dashboard with dials, heater, radio, tray and glove box; a thin steering wheel with two spokes; seats of cloth and vinyl with head rests on posts; linings in the doors, belts, grips, sun visors, gear lever, hand brake and pedals |

**Known, but only from words:** the steering wheel has two spokes at about eight and four o'clock, the dashboard is straight and slanted, and a round switch and buttons sit on the left of the column
([paultan.org](https://paultan.org/2021/08/30/proton-saga-knight-concept-by-saharudin-busri-more-images-now-with-a-full-width-digital-dashboard/), read in the short text of a web search: the page itself does not let programs in). 1.3 litres, one camshaft, a carburettor.

**Guessed:** all the rest. That the inside is brown, where each thing lies under the bonnet, how the boot looks, the pattern of the seats. It is how such a car was built then, made to fit into the room that the body leaves.
**The owner was asked for photos** on 29 December 2026: engine, boot, dashboard, seats, a door from inside, the back with the plate. When they come, compare them first.

**How it is made**

- In the city one sees the inside through the windows, so it is in the near shape: `sagaInside` in `carshapes.js`. A car with `inside` in its table has an inside of its own, `lining` is the colour of its roof and pillars.
- All other things are in `sagaparts.js`: they are only seen with something open. `OWN` in `carparts.js` says which car has parts of its own, see [moving-cars.md](moving-cars.md#a-car-with-parts-of-its-own).
- New surfaces: metal, vinyl and cloth that carry their own shade, see [car-paint.md](car-paint.md#metal-vinyl-and-cloth).

**Learned on the way**

- A hose or cable that dips below the painted ledge over a wheel is seen as a loose black dash. Keep it above y 0.682, or end it in something.
- The padded beam of the dashboard has to stop on both sides of the instruments, or the driver does not see the dials. A test looks at them from the eye of the driver.
- The lining on the engine's side of the doors showed as a brown strip in the rear corners of the bay. The floor ends at x 0.836 now.
- A light lining shows what a dark one hides: around the open doors its rim lay on the same line as the paint or came 0.7 mm through it, as a row of light dots. It ends 2 mm earlier now, and the seal covers
  the panel above the windows by 3 mm. A test looks along these edges.
- Pictures made without a graphics chip have single light and dark dots on the paint and at edges that are not in the car. Chrome's own drawing program (SwiftShader) makes them. With the second one (Mesa: start
  Chrome with a screen and `--use-gl=angle --use-angle=gl`) they are gone. What both show is a fault of the car.

## Not like the real one

- **Left out on purpose:** the names "Proton" and "Saga", and the moon and star in the badge (no logos). The badge is a rhombus of chrome with a blue field.
- **Guessed:** nearly all of the inside, the engine and the boot, see [above](#the-inside-the-engine-and-the-boot). Also the numbers of the colours and how common each one is: white, blue, bronze and blue-green were seen on photos.
- **A little different:** the lip below the front bumper is about 1 cm hollower on the real car.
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
