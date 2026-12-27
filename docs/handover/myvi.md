# The first Perodua Myvi: notes, 27 December 2026

The fourth real car, after the [Kancil](kancil.md), the [Saga](saga.md) and the [Wira](wira.md): the Perodua Myvi of 2005, the hatchback with five doors, as the 1.3 with spoiler, fog
lamps and alloy wheels. It is made in code. No model and no picture of others is in it.

**Not finished yet.** The owner wants the work to go on in the cloud. What is missing stands under [Still to do](#still-to-do).
**Not on the streets either**, like the other three: `cars` is 0 in `src/core/settings.js`, and the Myvi is not in the lists `MIX` and `PARKED` of `src/life/traffic.js`.

## Still to do

The owner wants to see pictures first. No pull request before the owner says so.

1. Bring the newest `main` into the branch.
2. The lower side of the spoiler looks brown on a silver car, because it shows the ground. On photos it is dark. The test "a spoiler carries the roof on over the rear window" still asks for paint there.
3. A dark smear lies on the tailgate and on the bumper just below it, best seen on a silver car from behind, at 11 o'clock. Not known yet whether it is the shadow of the car on itself or a wrong light.
4. From the front left, low, short dark dashes show along the roof. Not looked at closely yet.
5. If triangles are left: two bars in the wide opening of the front bumper (y 0.358 and 0.398, dark on dark), and rounder discs in the lamps.
6. Look at it by day and by night, with lamps, brakes and indicators, in all three distances, next to the Kancil, the Saga and the Wira, in a street, and on the weakest level.
7. All tests, `npm run build`, a code review. So far only the 36 tests in `tests/myvi.test.js` and `tests/carplates.test.js` were run, and they pass.
8. Finish this note: how much more everybody loads (the Wira: 5.6 kB), and what is not like the real one.

## Number plate with a story

Every car of a model carries the plate of its very first car, a wish of the owner. For the Myvi it is **`Myvi`**: at its launch on the evening of 25 May 2005, in a hotel in Kuala Lumpur with
the Deputy Prime Minister of that time, Najib Razak, and the president of Daihatsu, the red car on the picture wears a black plate with this word in white.

- **It is a plate for a show, not a number for the road.** Which number the first Myvi got was not found. A red press car of June 2005 had `PERODUA 1451`.
- Sources: [Daihatsu about the launch](https://www.daihatsu.com/news/2005/05052601.html), [a picture of the launch](https://carro.co/my/blog/perodua-brief-history),
  [the press car](https://www.motaauto.com/the-perodua-myvi-is-20-years-old/), [the numbers with PERODUA](https://www.platehaus.my/special-series/PERODUA).
- A little different in the game: on the real plate the word has the slanted letters of the name on the tailgate.

## Look at it

`npm run dev`, then `/dev/studio.html?m=/dev/cars.js&name=myvi` (`myvi1` and `myvi2`: the simpler forms), or `/dev/fleet.html`. What to write into the console stands in the note of the
[Wira](wira.md#look-at-it). Good places to look from, each time with `to` near the middle of the car:

```js
test.set([{ model: 'myvi', x: 0, z: 0, color: 0xaab0b3 }]);
await test.look({ from: [3.6, 1.15, 1.9], to: [1.2, 0.66, 0.05], hours: 11, fov: 36 }); // front
await test.look({ from: [-4.8, 1.15, 0.35], to: [-1.2, 0.86, 0], hours: 11, fov: 30 }); // back, shows the smear
await test.look({ from: [-4.2, 1.1, -1.3], to: [-1.45, 1.42, -0.1], hours: 11, fov: 17 }); // under the spoiler
await test.look({ from: [4.5, 1.46, -1.93], to: [-0.6, 1.46, 0.1], hours: 11, fov: 12 }); // the dashes on the roof
```

## Where it is

- `src/life/carshapes.js`, from "the first Perodua Myvi" on. `MYVI` is the table with all places, `myviOutside` puts on lamps, plates, badges, handles, mirrors and the spoiler, `myviSmall`
  what one only sees near by. `MYVI_COLORS` are the colours.
- The table and the pieces were written with scripts that are not in the repository. From now on change the file by hand.
- New in `panelsOf` and `bumpersOf` for this car, explained there: flared wheel arches, a groove along the doors, lines between bumpers and wings, a ledge under the tailgate. None of the
  other vehicles changed by it: every number of their shapes was compared with the version before. Keep it so.
- Triangles: 5,028 near, 778 in the middle, 144 far away. The heaviest of the other cars has 5,114, 778 and 144, and no car may have more: only near by some are left.

## Sizes

| | In the game | Where from |
| --- | --- | --- |
| Length, width, height | 3.72 m, 1.665 m, 1.55 m | [the data sheet of Perodua, May 2005](https://paultan.org/2005/05/26/perodua-myvi-technical-datasheet/) |
| Between the axles | 2.44 m | the same |
| From wheel to wheel | 1.455 m in front, 1.465 m at the back | the same |
| Tyres | 175/65 R14 | the same |

All other places were measured on photos of Wikimedia Commons, with the sizes above as the ruler. The photos were only looked at:

| What | Photo |
| --- | --- |
| to measure | `2006 Perodua MyVi EZi front.jpg` and `rear.jpg`, `2007 Perodua MyVi front.jpg` and `rear.jpg`, `2006 Perodua MyVi, KL.jpg`, `2007 Perodua Myvi SXi.jpg`, `Perodua Viva and Perodua Myvi (1).jpg` |
| from the side, rims | `Myvi.jpg` (its rims are not the original ones), `Perodua MyVi (front), Kuala Lumpur.jpg` and `(rear)` (original rims) |
| the sister model | `Daihatsu Sirion 03.jpg`, `Daihatsu Sirion (M300) 101023634.jpg` |

The outlines of the car were laid over several of them and lie on the real ones. Metres, x forward from the middle of the car, y up, z to the side:

| What | Where |
| --- | --- |
| Axles, wheels | x 1.145 and −1.295, radius 0.2915; five leaning openings between 0.086 and 0.173 from the hub, four bolts at 0.05 |
| Head lamps | reflector z 0.62, y 0.83; round indicator z 0.475, y 0.727 |
| Front bumper | opening z up to 0.48, y 0.33 to 0.44; fog lamps z 0.546, y 0.368; plate y 0.502; cover of the tow hook z 0.42, y 0.521, right side only |
| Tail lamps | red above, clear below with two round reflectors at y 0.965 (indicator) and 0.862, z 0.64 |
| Tailgate | lower edge y 0.629, its corners cut off from z 0.503 on; plate y 0.829; name z 0.346 to 0.526, y 0.732 to 0.77, right side only |
| Ledge of the bumper under it | 5 cm deep in the middle, 2.7 cm at z 0.45. It looks up and is bright |
| Rear bumper | cover of the tow hook z −0.48, y 0.538, left side only; red reflectors z 0.57, y 0.363 |
| Handles | x −0.144, y 0.88 and x −1.068, y 0.904 |
| Petrol flap, left side only | x −1.405, y 0.891, round, radius 0.074 |

## What the photos show

For everybody who cannot open them. All of this is built, unless it stands under [Still to do](#still-to-do):

- **Side:** the frames of the doors have the colour of the car. A shoulder runs under the windows, a groove 1 cm deep along the lower part of both doors. The wheel arches stand out strongly
  and have a lip of 4 to 5 cm. In the window of the rear door a dark upright and a small fixed pane. The handles are bars over a round bowl, both in the colour of the car: dark above, light below.
- **Mirrors:** in the colour of the car with a clear strip, on a black foot and a black triangle.
- **Front:** big lamps of clear glass, pointed behind, with a black outline of 1 cm. A chrome wing with a small oval badge on the edge of the bonnet, below it a slim black grille with a thin light
  bar. The lip under the bumper is higher in the middle.
- **Back:** a broad black border with round corners around the glass. The plate lies in a hollow whose lower edge shines, below a panel with the badge. A wiper, its foot on the right.
- **Spoiler:** it carries the roof on to a thin edge. Below it is dark, and its ends come down to the upper corners of the window. In front of it a short aerial, leaning back by 45 degrees.
- **Rims:** the openings are narrow inside, about 40 degrees wide outside, with a bright bevel along one edge.

## Guessed

The inside, by eye. How common each colour is: the first Myvi came in [these colours](https://paultan.org/2005/05/19/perodua-myvi-colours-the-myvi-rainbow-p/). No logos: the badges are plain ovals.
