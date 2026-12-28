# The Perodua Kancil: notes, 28 December 2026

The first car in the game that is a real one: the Kancil as it was built from 1994 to 1997, with square head lamps and five doors. It is made in code, like the other cars. No
model and no picture of others is in it.

**Tuned on 28 December 2026** ("Tune the Kancil", the owner said), to look like the real one:

- **Outside**, all measured anew: the length, both bumpers, the square lamps with their seals, the shoulder below the windows, the raised middle of the bonnet, the slats in front
  and below the windscreen, the folds along the sides, the painted post between the doors, handles, locks and wheel nuts.
- **Inside** it has its own things now: a light dashboard with a deep tray and a hood over the dials, front seats in one piece up to the head, doors with cloth, a crank and a
  loudspeaker. Door tops, window frames and pillars are bare metal in the colour of the car.
- **Under the bonnet** is an engine with three cylinders.

**Not on the streets yet.** The owner switched the cars off on 24 December 2026 (`cars` is 0 in `src/core/settings.js`), and this stays so. The Kancil is not in the lists
`MIX` and `PARKED` of `src/life/traffic.js` either: with cars switched on one would not meet it. One entry in `MIX` brings it into the traffic. In `PARKED` the shares add
up to 100, and what comes after the 100 is never taken: give it a share of another car. Tried with eight shares from 7 to 40: the test "traffic, city centre" passes with seven of
them. With 30 one car in ten minutes appears in view. That is the traffic, not the Kancil: more hatchbacks or vans can do the same.

Every Kancil carries the number plate of the very first one, `1st Kancil`: see [number plates with a story](wira.md#number-plates-with-a-story).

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
- What only the Kancil has: `kancilPanels` (nose and tail), `kancilOutside` (lamps, strips, handles, mirrors), `kancilSmall` (wipers, badge, exhaust, third brake lamp),
  `kancilCabin` and `tallSeat` (the inside), `kancilDoor` (what is on the doors).
- **New words for the tables**, for every car: `ridge`, `ledge`, `post`, `creases`, `own`, `bare`, `vinyl`, `trims`, `cylinders`, and for the bumpers `crease`, `round`, `slope`,
  `seam`. What they do stands above the function that reads them. A surface with `slats` shows an air intake with slats that costs no triangles. No other car uses them yet, and
  none has changed.
- The wheels are those of the other cars, with a cap of their own that has eight slots (`cap` in the table).
- Triangles: 6,687 near, 758 in the middle, 144 far away, 9,853 with moving parts. Near by and with moving parts up to 10,000 are allowed (`MOST_NEAR` in `tests/carlook.js`),
  further away no more than the heaviest of the other cars has: 778 and 144. So there is nearly no room left.
- It took 9 kB (compressed), the Saga 5 kB more, the tuning of the Kancil another 5.5 kB. Since 28 December 2026 only somebody who sees cars loads their shapes, see
  `src/workshop/cars.js`.
- `tests/kancil.test.js` checks size, wheels, lamps, number plates, the lines around the doors, what one sees at 66 places, seats and dashboard, that there are no gaps, that
  nothing of the inside sticks out, and that the driver sees the steering wheel. `tests/movingcar.test.js` opens and shuts it.

## Sizes

- **Length: 3.345 m, but the pages do not agree.** 3.345 m stand at [Carfolio](https://www.carfolio.com/perodua-kancil-3014) for the Kancil of 1997 and at
  [Parkers](https://parkers.co.uk/perodua/nippa/hatchback-1997/trim-ex/specs) for the Nippa of 1997, the Kancil as it was sold in Britain. The list of Perodua of 2009 says 3.365 m, for a
  later one with other bumpers, and [Wikipedia](https://en.wikipedia.org/wiki/Perodua_Kancil) 3.395 m. Nobody gives a number for 1994 to 1996. On the photos it came out at 3.33 m, so the
  shortest one was taken.
- Width 1.405 m, height 1.415 m, 2.280 m between the axles, tyres 155/70 R12: from that list of 2009 (`allcarcentral.com/Perodua-pdf/Perodua_Kancil_2009.pdf`). The pages with 3.345 m say
  1.395 m wide, others tyres 145/70 R12.
- These numbers are from web searches. The pages themselves were not opened: the network of the cloud does not allow them.

**How the rest was measured.** For each photo a small program worked out where the camera had stood: it moved a camera around the model until wheels, lamps and corners lay where
they lie on the photo. From there the model was drawn once more and laid beside the photo, and a line on the photo could be read in metres. The photos are from Wikimedia Commons
and were only looked at, as those of the inside of [a Mira of
1992](https://www.curbsideclassic.com/curbside-classics-asian/curbside-classic-1992-daihatsu-mira-l200-gran-limited-not-exactly-gran-but-not-that-limited-either/):

| Side | Photo |
| --- | --- |
| right side | `Perodua Kancil in Penang, Malaysia (1).jpg` |
| front | `Perodua Kancil (first generation) (front), Kuala Lumpur.jpg`, `Perodua Kancil (2).jpg`, `Perodua Kancil (3).jpg` |
| back | `Perodua Kancil GX 660 (pre-facelift) (1).jpg`, `Perodua Kancil rv.jpg`, `Perodua Kancil (4).jpg` |
| inside | through the windows of these cars, and `Daihatsu Mira Parco 4WD Type S L210S interior.jpg`: the Kancil was made from this Daihatsu |
| to compare | `1994-1997 Perodua Kancil in Bukit Bintang, Kuala Lumpur.jpg` |

How exact: about 1 cm outside, 2 cm inside. Metres, x forward from the middle of the car, y up, z to the side:

| What | Where |
| --- | --- |
| Axles, wheels | x 1.095 and −1.185, radius 0.261, cap 0.17 |
| Half the width | 0.702 at y 0.605, 0.693 at 0.72, 0.68 at 0.81; the window stands 4 cm further in, behind the shoulder at y 0.87 to 0.90 |
| Head lamps | z 0.37 to 0.616, y 0.563 to 0.702, with a black seal of 1 cm around them |
| Slot between them, badge | z up to 0.314, y 0.597 to 0.652; badge at y 0.6245, radius 0.0295 |
| Front bumper | lamps z 0.444 to 0.604, y 0.442 to 0.496; intake with four slats z up to 0.389, y 0.341 to 0.496; plate 42 × 10 cm at y 0.392 |
| Tail lamps | z from 0.51 on and around the corner, y 0.608 to 0.818, amber above 0.72; the clear one z 0.527 to 0.609, y 0.692 to 0.749 |
| Rear window | y 0.912 to 1.30, corners rounded by 6 to 7 cm |
| Third brake lamp | y 0.955 to 1.002, z up to 0.08, in a grey box behind the window |
| Rear plate | in a hollow, z up to 0.34, y 0.289 to 0.466 |
| Gaps of the doors | x 0.69, −0.254 and, at y 0.81, −1.14; the last one goes around the wheel |
| Black strip on the doors | x −1.025 to 0.842, y 0.525 to 0.582 |
| Handles, lock | x −0.981 and −0.0865, y 0.811 and 0.799; lock x −0.141, y 0.728 |
| Side lamp on the wing | x 0.934, y 0.728 |
| Mirrors | x 0.50 to 0.61, y 0.90 to 1.00, z up to 0.83 |
| Petrol flap, left side only | x −1.295, y 0.80 |
| Front seats | middle z 0.29, upper end y 1.138, shoulders at y 0.90; the head part is 15 cm wide above and 26 cm below |
| Rear seat | upper end y 0.945 |
| Dashboard | upper side y 0.90; tray z −0.47 to 0.05; hood over the dials z 0.05 to 0.51, y up to 0.985; heater y 0.714 to 0.767; radio z −0.16 to 0.07 |
| Steering wheel | middle y 0.82, 40 cm across |

## The engine

Three cylinders in line, one camshaft above, a carburettor, 659 cm³, 68 × 60.5 mm, 31 PS: the list of Perodua of 2009, [Wikipedia](https://en.wikipedia.org/wiki/Perodua_Kancil)
and [a page with service data](https://ndoo.sg/projects:automotive:kancil:k4_660_service). So it has three plugs and a short block. **Where battery, air filter, bottles and brake
pump stand is guessed**: no free photo of an open Kancil was found.

## Not like the real one

- **Left out on purpose:** the names "Kancil" and "Perodua" and the mouse deer in the badge (no logos). Also what owners added later: wind deflectors over the windows, spoilers,
  stickers.
- **Guessed:** the places in the engine bay. Inside, what one cannot see through the windows: steering wheel, radio, heater, glove box and pedals are those of the Daihatsu, in
  the light grey of the Kancil. Also the numbers of the colours and how common each one is. Six names are from [Wikipedia](https://en.wikipedia.org/wiki/Perodua_Kancil): Kristal
  White, Kilauan Silver, Bunga Raya Red, Blue Mica, Classic Blue, Violet Purple. The light blue one was seen on a photo, its name is not known.
- **Not looked at:** two videos on YouTube (a tour of a Kancil 660 of 1996, and a red one with its bonnet open), the gallery of paultan.org, which turns automatic visitors away,
  and a model on Sketchfab. Photos of the dashboard, a door from inside and the open bonnet would settle what is guessed.
- **Not built:** the later Kancil with its other lamps and bumpers (August 1997, 2000 and, with round lamps, 2002).

## Repaired for all cars on the way

The number plates looked like noise, and front and rear did not match. Shirts of drivers had speckles. The number of a car gets tiny errors on its way through the graphics
chip, so every dot chose another letter or another shirt. `carPaint()` rounds it now. No test can see this: look at a plate and a driver close by after a change there.

The dark lines around the doors were half as wide on 4 m of them, most of all above the sill. Repaired on 28 December 2026, see the note of the [Wira](wira.md#repaired-on-the-way).

## The next car

The second and the third one are built: see [the Saga](saga.md), also for how to make one more, and [the Wira](wira.md).
