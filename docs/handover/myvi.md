# The first Perodua Myvi: notes, 27 December 2026

The fourth real car, after the [Kancil](kancil.md), the [Saga](saga.md) and the [Wira](wira.md): the Perodua Myvi of 2005, the hatchback with five doors, as the 1.3 with spoiler, fog
lamps and alloy wheels. It is made in code. No model and no picture of others is in it.

**On the streets only in the jams**, since 28 December 2026: [roads.md](../roads.md#the-cars-in-the-3d-city). The other traffic is switched off (`cars` is 0 in `src/core/settings.js`), and the Myvi is not in the lists `MIX` and `PARKED` of
`src/life/traffic.js`. How to bring a car in stands in the note of the Kancil.

## Number plate

Blank since 29 December 2026, like [all number plates](wira.md#number-plates). The name on the tailgate is no plate: it stays.

Before that every Myvi carried **`Myvi`**, the plate of the very first one: at its launch on the evening of 25 May 2005, in a hotel in Kuala Lumpur with
the Deputy Prime Minister of that time, Najib Razak, and the president of Daihatsu, the red car on the picture wears a black plate with this word in white.

- **It is a plate for a show, not a number for the road.** Which number the first Myvi got was not found. A red press car of June 2005 had `PERODUA 1451`.
- Sources: [Daihatsu about the launch](https://www.daihatsu.com/news/2005/05052601.html), [a picture of the launch](https://carro.co/my/blog/perodua-brief-history),
  [the press car](https://www.motaauto.com/the-perodua-myvi-is-20-years-old/), [the numbers with PERODUA](https://www.platehaus.my/special-series/PERODUA).

## Look at it

`npm run dev`, then `/dev/studio.html?m=/dev/cars.js&name=myvi` (`myvi1` and `myvi2`: the simpler forms), or `/dev/fleet.html`. What to write into the console stands in the note of the
[Wira](wira.md#look-at-it). Good places to look from, each time with `to` near the middle of the car:

```js
test.set([{ model: 'myvi', x: 0, z: 0, color: 0xaab0b3 }]);
await test.look({ from: [3.6, 1.15, 1.9], to: [1.2, 0.66, 0.05], hours: 11, fov: 36 }); // front
await test.look({ from: [-4.8, 1.15, 0.35], to: [-1.2, 0.86, 0], hours: 11, fov: 30 }); // back
await test.look({ from: [-4.2, 1.1, -1.3], to: [-1.45, 1.42, -0.1], hours: 11, fov: 17 }); // under the spoiler
await test.look({ from: [4.5, 1.46, -1.93], to: [-0.6, 1.46, 0.1], hours: 11, fov: 12 }); // the dark lines along the roof
```

## Where it is

- `src/life/carshapes.js`, from "the first Perodua Myvi" on. `MYVI` is the table with all places, `myviOutside` puts on lamps, plates, badges, handles, mirrors and the spoiler, `myviSmall`
  what one only sees near by. `MYVI_COLORS` are the colours.
- How paint, chrome, lamps and windows shine, and which colours are metallic: [car-paint.md](car-paint.md).
- The table and the pieces were first written with scripts that are not in the repository. Change the file by hand.
- New in `panelsOf` and `bumpersOf` for this car, explained there: flared wheel arches, a groove along the doors, lines between bumpers and wings, a ledge under the tailgate. None of the
  other vehicles changed by it: every number of their shapes was compared with the version before. Keep it so.
- New words in the table, for every car that needs them. `whole`: a dark line is as wide on one side of its gap as on the other. `panes`: the windows of the simpler shapes follow a
  side that is very round. In `Panels.add` the last thing may be a word: then the light runs on only between pieces with the same word.
- The middle shape is touchy: the points of `waist` and the angles in `simple` decide how the sides are cut into triangles. The numbers in the table were chosen so that each of them may
  change by 1 cm (the angles by 3 degrees) and the side stays smooth.
- Triangles: 6,828 near, 778 in the middle, 144 far away. Near by a car may have up to 10,000 since 28 December 2026 (`MOST_NEAR` in `tests/carlook.js`), if weak devices can still run it. Further
  away no car may have more than the heaviest of the others: 778 and 144, so none are left there. With [moving parts](moving-cars.md) it has 9,992 of 10,000: whoever adds something has to take something away.
- It took 7.6 kB (compressed), and the front of 29 December 4 kB more. Only somebody who sees cars loads that, see `src/workshop/cars.js`.
- `tests/myvi.test.js` checks size, wheels, lamps, the dark lines, what one sees at 81 places, the light on the sides, and that they have no dents. The checks that all old cars have to
  pass are in `tests/carlook.js`, those for all vehicles in `tests/vehicles.test.js`, those for the plates in `tests/carplates.test.js`.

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

For everybody who cannot open them. All of this is built:

- **Side:** the frames of the doors have the colour of the car. A shoulder runs under the windows, a groove 1 cm deep along the lower part of both doors. The wheel arches stand out strongly
  and have a lip of 4 to 5 cm. In the window of the rear door a dark upright and a small fixed pane. The handles are bars over a round bowl, both in the colour of the car: dark above, light below.
- **Mirrors:** in the colour of the car with a clear strip, on a black foot and a black triangle.
- **Front:** big lamps of clear glass, pointed behind, with a black outline of 1 cm. A chrome wing with a small oval badge on the edge of the bonnet, below it a slim black grille with a thin light
  bar. The lip under the bumper is higher in the middle.
- **Back:** a broad black border with round corners around the glass. The plate lies in a hollow whose lower edge shines, below a panel with the badge. A wiper, its foot on the right.
- **Spoiler:** it carries the roof on to a thin edge. Below it is dark, and its ends come down to the upper corners of the window. In front of it a short aerial, leaning back by 45 degrees.
- **Rims:** the openings are narrow inside, about 40 degrees wide outside, with a bright bevel along one edge.

## The front that is not flat

A wish of the owner, 29 December 2026: "i look at the front part still feeling like plastic". The Myvi came first, as a sample on the [page to check the cars](moving-cars.md#the-page-to-check-the-cars). Then the owner wrote "Build the other 14":
since the same day all 15 real cars have such a front.

- **The slim grille** goes in by 3 to 6 cm. Its light bar is half round and bends back into the edge at both ends.
- **The wide opening** in the bumper is 5 to 10 cm deep: two thick bars 1 to 2 cm behind the paint, further back the radiator with its tubes and fins. The graphics chip draws the fins, they need no triangles.
- **The paint turns inwards** around both openings, in a round edge of 3 to 4 mm. A thin sheet with a hole looked like plastic, too.
- **The fog lamps** lie 1.5 cm deep in black frames, with a post between lamp and opening.
- **A lip** along the lower edge of the bumper stands out by about 1 cm. Where it looks down it is black (`lip` in the table of the bumper): as paint that strip caught the sky, a row of light dots. **The badge** is a raised round ring on a chrome wing with a ridge.
- It is only in the near shape and in the one with moving parts: `myviGrille` and `myviOpening` in `carshapes.js`. The two simpler shapes did not change. How it is made: [Openings in a front](moving-cars.md#openings-in-a-front).
- **522 triangles more** near by. In the jam at Ampang Park a weak device draws no near car at all, a strong one about 30.
- **Guessed:** how deep all this is, how thick the bars are and how far the lip stands out. Photos of the front could not be opened that day. **No mesh** behind the bars: a shop sells a honeycomb mesh for exactly this
  car as an extra, so the original most likely had none. No folds in the bumper besides the lip: none are known.

## Not like the real one

- **Left out on purpose:** the logos. The badge in front is a plain ring, the one at the back a plain oval of chrome.
- **Number plate:** blank, see above.
- **Guessed:** the depth of the front, see above, and the inside, by eye. Also the numbers of the colours and how common each one is. Five of the [seven colours of 2005](https://paultan.org/2005/05/19/perodua-myvi-colours-the-myvi-rainbow-p/)
  are there: red, silver, black, orange and gold.
- **Simpler than the real one:** the fog lamps shine together with the head lamps. Weak devices draw the car from far away like the saloon, as they do with all old cars.
- **Not built:** the other versions of the Myvi, also those without spoiler, fog lamps and alloy wheels.

## Repaired on the way

- **The lower side of the spoiler** is dark now. It was paint, and showed the brown of the ground.
- **The dark smear on the tailgate and the bumper** is not a fault of the car. It is the soft shade that the game puts into inner corners: it is gone when that is switched off, and the
  Kancil and the Wira have the same. One fault was there too: the light on the ledge under the tailgate jumped by 15 degrees from one piece to the next.
- **The dark dashes along the roof** were a fault. A piece of paint shows only one dark line, so where two lines ran along its edges one of them was half as wide, on 2.3 m on each side of
  the car. `turn` in `Panels` cuts these pieces in another way. 3 cm are left, at the lower front corner of the front door. The Kancil, the Saga and the Wira had the same fault, more of
  it. They were repaired on 28 December 2026, see the note of the [Wira](wira.md#repaired-on-the-way).
- **A bright fin on the rear door**, in front of the wheel, in the middle shape. Weak devices show it from 7 metres on.
- **Paint came through the windows** of the doors in the middle shape.
- **Red dots under the front plate** in the middle shape: a strip of paint 3 mm high was left between the plate and the opening.
- **The reflectors in the rear bumper** shone with the lamps and the brakes. They only are red now.
- **Smaller things:** road dust on the covers of the tow hooks, a line of the bonnet across the grille, a gap in the letter M on the tailgate. The lamps are rounder, and in the wide
  opening in front lie two bars.

## Where it was looked at

On 27 December 2026 in a hidden Chrome without a graphics chip: by day and by night with lamps, brakes and indicators, in all three distances and all five colours, next to the Kancil, the Saga
and the Wira, in Jalan Galian beside Maluri station by day and by night, and on both weak levels. All tests and `npm run build` pass. How smooth the game is with many of these cars was not
measured: that needs a real graphics chip.

The new front on 29 December 2026 in the same way: near by from all sides, in five colours, with the bonnet open and shut, with and without the soft shade in corners, by day and by night, and in the jam at Ampang Park on
`high`, `medium` and `low`. Not on a real phone, and not beside a photo.
