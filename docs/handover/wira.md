# The first Proton Wira: notes, 27 December 2026

The third real car in the game, after the [Kancil](kancil.md) and the [Saga](saga.md): the Proton Wira of 1993, the saloon with four doors, as the 1.6 XLi looked at its launch.
It is made in code. No model and no picture of others is in it.

**On the streets only in the jams**, since 28 December 2026: [roads.md](../roads.md#the-cars-in-the-3d-city). The other traffic is switched off (`cars` is 0 in `src/core/settings.js`), and the Wira is not in the lists `MIX` and `PARKED` of
`src/life/traffic.js`. How to bring a car in stands in the note of the Kancil.

## Number plates

**All number plates are blank, a wish of the owner of 29 December 2026:** the black plate is there, without a word and without a number. That holds for every vehicle: the 15 real cars,
the generic ones, buses, lorries and motorbikes. Nothing writes on a plate any more, see `K.plate` in `carPaint()` in `src/life/carshapes.js`; `tests/carplates.test.js` keeps it so.
The buses, vans and taxis of [road-vehicles.md](road-vehicles.md) get theirs from `plate()` in `src/transit/road/fittings.js`, black or white and blank, too; `tests/road-vehicles.test.js` looks at each of them from in front and from behind.

Below a front plate there is no strip of paint that is only millimetres wide: from a few metres away it is a row of light dots, and on a blank plate that looks like writing. So on the Axia and the
Inspira the plate now hangs 12 mm lower, over the edge of the opening, and on the Rusa 4 mm lower.

For two days it was different. From 27 December 2026 on every Saga, Kancil and Wira carried the plate of the very first car of its model, then also the [Myvi](myvi.md#number-plate), and all others
had numbers of their own. The texts and the code that painted them are in the history of the repository, in commit `fc561e4`. What was found out about the plates of the first cars:

| Car | Plate | Its story |
| --- | --- | --- |
| Saga | `PROTON 1` | The first Saga, July 1985. The Prime Minister, Mahathir Mohamad, handed it to the King of that time, Sultan Iskandar of Johor. A real number, the first of a series that was made for Proton. |
| Kancil | `1st Kancil` | The first Kancil from the factory in Rawang, a red one of 1994. Perodua kept it: it stands in the head office and wears this plate in front and at the back. |
| Wira | `WIRA 1.6XLi` | 21 May 1993, Putra World Trade Centre in Kuala Lumpur: the first Wira that people saw, a black 1.6 XLi, rolled out of a dome on the stage with this plate. |

- **Only the first one is a real number.** The other two are plates for a show. Which numbers the first Kancil and the first Wira got for the road was not found.
- Each plate was seen on photos: [the Saga of 1985 and later](https://paultan.org/2020/07/06/opinion-an-ode-to-an-old-friend-the-proton-saga),
  [the first Kancil in 2019](https://paultan.org/2019/08/29/perodua-kancil-kini-25-tahun-model-paling-mampu-milik-di-malaysia-legasi-asas-kepada-viva-dan-axia/) and
  [in 2017](https://paultan.org/2017/01/20/gallery-perodua-has-come-a-long-way-since-1993/),
  [the launch of the Wira](https://www.wapcar.my/news/the-proton-wira-was-launched-28-years-ago-changing-malaysias-automotive-landscape-28345).
  About the numbers with PROTON: [Platehaus](https://www.platehaus.my/special-series/PROTON).

## Look at it

`npm run dev`, then open `/dev/studio.html?m=/dev/cars.js&name=wira` (`wira1` and `wira2`: the simpler forms). The page stays black until one writes into the console:

```js
await studio.look({ dist: 6, turn: 130, up: 1.4, aim: 0.7, fov: 40, hours: 15 })
```

All three next to each other, with lamps and brakes: open `/dev/fleet.html` and write:

```js
test.set(['saga', 'kancil', 'wira'].map((model, i) => ({ model, x: 0, z: (i - 1) * 2.6, color: 0x24508c, lights: 1, brake: 1 })));
await test.look({ from: [7, 2, 4], to: [0, 0.7, 0], hours: 20 })
```

## Where it is

- `src/life/carshapes.js`, from "the first Proton Wira" on. `WIRA` is the table with all places, `wiraOutside` puts on lamps, plates, strips, handles and mirrors, `wiraSmall` what
  one only sees near by. `WIRA_COLORS` are the colours. What all three old cars share stands above the Kancil, from "old cars of Malaysia" on.
- Triangles: 6,808 near, 768 in the middle, 138 far away. Near by up to 10,000 are allowed (`MOST_NEAR` in `tests/carlook.js`), further away
  no more than the heaviest of the other cars has: 778 and 144.
- **The front goes in** since 29 December 2026, near by and in the form with moving parts, see [Openings in a front](moving-cars.md#openings-in-a-front): two slots on each side of the badge, and beside the number plate two slats in the colour of the car with the radiator behind them. **Guessed:** how deep all this is.
- It took 5.6 kB (compressed). Only somebody who sees cars loads that, see `src/workshop/cars.js`.
- `tests/wira.test.js` checks size, wheels, lamps, the gaps, what one sees at 97 places, and that the sides have no dents. The checks that all old cars have to pass are in
  `tests/carlook.js`, those for all vehicles in `tests/vehicles.test.js`.

## Sizes

| | In the game | Where from |
| --- | --- | --- |
| Length | 4.36 m | [CarsGuide](https://www.carsguide.com.au/proton/wira/car-dimensions/1995), [Carsales](https://www.carsales.com.au/research/proton/wira/1996/xli/), [auto-data.net](https://www.auto-data.net/en/compare?carId1=8257). The 4.27 m on many pages is the car with the hatch |
| Width | 1.69 m, over the strips on the doors | CarsGuide, Carsales. auto-data.net says 1.68 m |
| Height | 1.385 m | all three |
| Between the axles | 2.50 m | all three |
| From wheel to wheel | 1.45 m in front, 1.46 m at the back | [Carsales, for the Mitsubishi Lancer](https://www.carsales.com.au/research/mitsubishi/lancer/1992/glxi/) from which the Wira was made |
| Tyres | 185/60 R14 | not sure. The other size that is named, 175/70 R13, is as high |

All other places were measured on photos of Wikimedia Commons, with the sizes above as the ruler. The photos were only looked at:

| What | Photo |
| --- | --- |
| to measure | `1994 Proton Wira (C90) 1.6 XLi 4-door saloon (01)` to `(04)`, `1995 Proton Wira (C90) XLi sedan (26404146375).jpg` and `(25799326374).jpg` |
| doors, windows and roof from the side | `1995-1996 Mitsubishi Lancer GLXi Automatic Sedan (28-03-2018) 01.jpg` to `08.jpg`: the same body, with another front, back and bumpers |
| a car of 1993 | `1993 Proton Wira saloon in Ipoh, Malaysia (01).jpg` and `(02).jpg` |
| the front, the plate and the wheels at the launch | the page about the launch, see above |

How exact: 26 places were seen on several of these 16 photos. Nine of ten agree within 4 mm, the worst within 11 mm. The finished car was laid over five of the photos, its
outlines lie on the real ones. Metres, x forward from the middle of the car, y up, z to the side:

| What | Where |
| --- | --- |
| Axles, wheels | x 1.37 and −1.13, radius 0.288, rim 0.19, five holes near the edge and four bolts |
| Half the width | 0.83 at y 0.51 to 0.69, 0.75 at the lower edge of the windows, 0.54 at the edge of the roof |
| Head lamps | z 0.33 to 0.66 behind one glass, then amber, clear at the tip; y 0.56 to 0.65 |
| Between them | two slots on each side, z up to 0.32, y 0.56 to 0.59 and 0.60 to 0.63; badge z up to 0.049, y 0.568 to 0.64 |
| Front bumper | opening z up to 0.64, y 0.33 to 0.465; plate z up to 0.29; panel with holes from z 0.54 on; clear lamp at the corner z 0.715 to 0.78, y 0.37 to 0.45 |
| Tail lamps | amber above red, y 0.61 to 0.84, from z 0.33 around the corner; small clear one z 0.347 to 0.395; plate between them y 0.655 to 0.765 |
| Rear bumper | long pad z up to 0.507, y 0.483 to 0.522 |
| Strips on the doors | x −0.80 to −0.17 and −0.16 to 0.89, y 0.49 to 0.52 |
| Handles | x −0.92 and −0.03, y about 0.80 |
| Mirrors | x 0.65, y 0.966, z 0.8475 |
| Petrol flap, right side only | x −1.35, y 0.80 |
| Exhaust, left side only | z −0.54, y 0.305 |

## Not like the real one

- **Left out on purpose:** the names on the body, and the sun and the crescent in the badge (no logos). The badge is a shield of chrome with a blue field.
- **Left out, because they are small:** the fine lines in the red lamps and the groove along the bumpers.
- **Guessed:** the inside, by eye. Also the numbers of the colours and how common each one is: black, silver and two kinds of blue were seen on photos.
- **Not built:** the car with the hatch at the back (Aeroback, from October 1993), and the later Wira with its other grille, fog lamps and tail lamps.

## Repaired on the way

- **The tyres of all cars, of the bus and of the lorry**, in the simpler form for the middle distance: tread and wall looked inwards, so one saw through them, and there was no inner
  wall. It was like this from the first version on. Seven triangles more for each wheel. The lorry has such wheels at the back near by too.
- **Road dust on one side only**, also from the first version on, on most vehicles: paint that looks up or down took how far aside it is for its height. So the left mirror and the left
  door handles were brown and the right ones clean, and on the bus and the lorry half of the roof. The second number of `uv` is the height now, for all paint.
- **A crease in the light on the wings** of the three old cars, on the Wira above the front wheel: where a cut of the side ends in the middle of an edge of the bonnet, the corner was lit
  like the side and not like the bonnet. See `between` in `Panels`.
- **The badge of the Saga** had a thin dark line down its middle. The paint draws the gaps between the doors where the first number of `uv` is near 0. A piece of paint that shall have
  no line gets a 9 there.
- **The dark lines of the Kancil, the Saga and the Wira** (28 December 2026) were half as wide on 4 to 6 m of each car. They have `whole` in their tables now, like the
  [Myvi](myvi.md). That alone left the line above the sill thin: the strip of paint there has gaps on three sides. So `turn` in `Panels` puts a new point on its fourth side.
  `evenLines` in `tests/carlook.js` checks it for all four cars. It does not see that a line gets narrower for some centimetres towards a corner. The longest such places
  are 15 cm: behind the rear window of the Kancil and at the edge of the roof of the Saga. Moving their points a little did not help.

## The next car

How to measure one stands in the note of the [Saga](saga.md). New since then: places that are seen on several photos were solved together, each photo with a camera of its own.
That is exact to a few millimetres. A sister model with the same doors helps when nobody took a picture straight from the side.
