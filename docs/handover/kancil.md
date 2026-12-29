# The Perodua Kancil: notes, 27 December 2026

The first car in the game that is a real one: the Kancil as it was built from 1994 to 1997, with five doors. It is made in code, like the other cars. No model and no
picture of others is in it.

**On the streets only in the jams**, since 28 December 2026: [roads.md](../roads.md#the-cars-in-the-3d-city). The owner switched all other cars off on 24 December 2026 (`cars` is 0 in `src/core/settings.js`), and this stays so. The Kancil is not in the lists
`MIX` and `PARKED` of `src/life/traffic.js` either: with cars switched on one would not meet it. One entry in `MIX` brings it into the traffic. In `PARKED` the shares add
up to 100, and what comes after the 100 is never taken: give it a share of another car. Tried with eight shares from 7 to 40: the test "traffic, city centre" passes with seven of
them. With 30 one car in ten minutes appears in view. That is the traffic, not the Kancil: more hatchbacks or vans can do the same.

Its number plates are blank, like [all of them](wira.md#number-plates) since 29 December 2026.

## Look at it

`npm run dev`, then open `/dev/studio.html?m=/dev/cars.js&name=kancil` (`kancil1` and `kancil2`: the simpler forms). The page stays black until one writes into the console:

```js
await studio.look({ dist: 6, turn: 130, up: 1.4, aim: 0.7, fov: 40, hours: 15 })
```

`turn` goes around the car, `hours: 21` is night. Next to other cars, with lamps and brakes, open `/dev/fleet.html` and write:

```js
test.set(['hatch', 'kancil', 'sedan'].map((model, i) => ({ model, x: 0, z: (i - 1) * 2.6, color: 0xa3201f, lights: 1, brake: 1 })));
await test.look({ from: [-7, 2, 4], to: [0, 0.7, 0], hours: 20 })
```

## Where it is

- `src/life/carshapes.js`, from "the Perodua Kancil" on. `KANCIL` is the table with all places, `KANCIL_COLORS` holds the colours. What it shares with the
  [Saga](saga.md) stands above it, from "old cars of Malaysia" on.
- The other cars are one smooth shell. One knows a Kancil by its windows, lamps and bumpers, so its body is put together from panels (`Panels`): a ribbon from the front
  bumper over the roof to the rear bumper, two sides and two bumpers. Pieces that meet at a small angle share their light, all others have an edge.
- The wheels are those of the other cars, with a cap of their own that has eight slots (`cap` in the table).
- Triangles: 6,646 near, 736 in the middle, 144 far away. Near by up to 10,000 are allowed (`MOST_NEAR` in `tests/carlook.js`), further away
  no more than the heaviest of the other cars has: 778 and 144.
- **The front goes in** since 29 December 2026, near by and in the form with moving parts, see [Openings in a front](moving-cars.md#openings-in-a-front): three slats in the slot between the lamps, a bar in the opening of the bumper and the radiator behind the number plate, the indicators a little back in the paint, a raised badge. **Guessed:** how deep all this is.
- It took 9 kB (compressed), the Saga 5 kB more. Since 28 December 2026 only somebody who sees cars loads their shapes, see `src/workshop/cars.js`.
- `tests/kancil.test.js` checks size, wheels, lamps, number plates, the lines around the doors, what one sees at 64 places, that there are no gaps, that nothing of the inside sticks
  out, and that the driver sees the steering wheel.

## Sizes

From Perodua, a list of 2009 (`allcarcentral.com/Perodua-pdf/Perodua_Kancil_2009.pdf`): 3.365 m long, 1.405 m wide, 1.415 m high, 2.280 m between the axles, tyres 155/70 R12.
That list is for a later Kancil. None was found for the first one. Other pages differ a little: 3.345 to 3.395 m long, 1.395 m wide, tyres 145/70 R12.

All other places were measured on photos of Wikimedia Commons, with the sizes above as the ruler. The photos were only looked at:

| Side | Photo |
| --- | --- |
| right side | `Perodua Kancil in Penang, Malaysia (1).jpg` |
| front | `Perodua Kancil (first generation) (front), Kuala Lumpur.jpg` |
| back | `Perodua Kancil GX 660 (pre-facelift) (1).jpg`, `Perodua Kancil rv.jpg` |
| to compare | `Perodua Kancil (2).jpg`, `Perodua Kancil EX Extra (1).jpg` and `(2).jpg`, `1994-1997 Perodua Kancil in Bukit Bintang, Kuala Lumpur.jpg` |

How exact: about 1 cm on the side, 1 to 3 cm at the front, 2 to 3 cm at the back. Metres, x forward from the middle of the car, y up, z to the side:

| What | Where |
| --- | --- |
| Axles, wheels | x 1.07 and −1.21, radius 0.261, cap 0.17 |
| Half the width | 0.7025 at y 0.55 to 0.6, 0.664 at the lower edge of the windows, 0.55 at the edge of the roof |
| Head lamps | z 0.37 to 0.60, y 0.545 to 0.70 |
| Slot between them, badge | z up to 0.306, y 0.592 to 0.643; badge at y 0.615, radius 0.046 |
| Front bumper | lamps z 0.433 to 0.597, y 0.428 to 0.483; black intake z up to 0.374, y 0.32 to 0.48; plate at y 0.384 |
| Tail lamps | z 0.50 to 0.65, y 0.605 to 0.81, amber above 0.72; the clear one z 0.516 to 0.593, y 0.677 to 0.726 |
| Rear window | y 0.885 to 1.30, corners rounded by 6 to 7 cm |
| Rear plate | y 0.331 to 0.456, z up to 0.245 |
| Black strip on the doors | x −1.10 to 0.80, y 0.53 to 0.59 |
| Handles | x −1.08 to −0.94 and −0.18 to −0.05, y about 0.81 |
| Mirrors | x 0.56, y 0.955, z 0.80 |
| Petrol flap, left side only | x −1.33, y 0.80 |

These are the places on the photos. Where pieces have to meet, the car in the game differs by up to 3 cm: the lamps in the front bumper end at z 0.585, the head lamps begin at
y 0.566, the tail lamps reach around the corner to z 0.677, and the rear plate is y 0.337 to 0.449 and z up to 0.25.

## Not like the real one

- **Left out on purpose:** the names "Kancil" and "Perodua" and the sign in the badge (no logos), locks and the nuts on the wheel caps.
- **Simpler:** the slot between the lamps has three slats, those of the real car are finer.
- **Guessed:** the inside. It has the light grey dashboard and dark seats of the photos, but its sizes are by eye. Also the numbers of the colours and how common each one is.
  Six names are from [Wikipedia](https://en.wikipedia.org/wiki/Perodua_Kancil): Kristal White, Kilauan Silver, Bunga Raya Red, Blue Mica, Classic Blue, Violet Purple. The light
  blue one was seen on a photo, its name is not known.
- **Not built:** the later Kancil with its other lamps and bumpers.

## Repaired for all cars on the way

Shirts of drivers had speckles, and so had the numbers that stood on the plates then. The number of a car gets tiny errors on its way through the graphics
chip, so every dot chose another shirt or another letter. `carPaint()` rounds it now. No test can see this: look at a driver and at the route of a bus close by after a change there.

The dark lines around the doors were half as wide on 4 m of them, most of all above the sill. Repaired on 28 December 2026, see the note of the [Wira](wira.md#repaired-on-the-way).

## The next car

The second and the third one are built: see [the Saga](saga.md), also for how to make one more, and [the Wira](wira.md).
