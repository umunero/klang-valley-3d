# The first Proton Saga: notes, 27 December 2026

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
- Triangles: 6,968 near, 778 in the middle, 144 far away. Near by up to 10,000 are allowed (`MOST_NEAR` in `tests/carlook.js`), further away
  no more than the heaviest of the other cars has: 778 and 144.
- **The front goes in** since 29 December 2026, near by and in the form with moving parts, see [Openings in a front](moving-cars.md#openings-in-a-front): two slots on each side of the badge, a bar in the opening of the bumper and the radiator behind it, the indicators a little back in the paint. **Guessed:** how deep all this is.
- It took 5 kB (compressed), the Kancil 9 kB: most of what it needs is shared now. Only somebody who sees cars loads that, see `src/workshop/cars.js`.
- `tests/saga.test.js` checks size, wheels, lamps, number plates, the lines around the doors, the bonnet and the boot, and what one sees at 85 places. The checks that all
  old cars have to pass are in `tests/carlook.js`.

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

## Not like the real one

- **Left out on purpose:** the names "Proton" and "Saga", and the moon and star in the badge (no logos). The badge is a rhombus of chrome with a blue field.
- **Guessed:** the inside, by eye. Also the numbers of the colours and how common each one is: white, blue, bronze and blue-green were seen on photos.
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
