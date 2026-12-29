# The Proton Satria Neo: notes, 28 December 2026

The thirteenth real car: the Proton Satria Neo, a small sporty car with three doors, built from 2006 to 2015. This is the form of the first years. It is made in code. No model and no picture of
others is in it.

**On the streets only in the jams**, since 28 December 2026: [roads.md](../roads.md#the-cars-in-the-3d-city). The other traffic is switched off (`cars` is 0 in `src/core/settings.js`), and the Satria Neo is not in the lists `MIX` and `PARKED` of
`src/life/traffic.js`. How to bring a car in stands in the note of the [Kancil](kancil.md).

## Look at it

`npm run dev`, then `/dev/garage.html?car=neo` with everything that moves, `/dev/studio.html?m=/dev/cars.js&name=neo` (`neo1` and `neo2`: the simpler forms), or `/dev/fleet.html`.

```js
test.set([{ model: 'neo', x: 0, z: 0, color: 0x9c1f22 }]);
await test.look({ from: [4.7, 1.4, 2.6], to: [0.1, 0.65, 0], hours: 11, fov: 38 }); // front
await test.look({ from: [-4.7, 1.5, 2.6], to: [-0.1, 0.7, 0], hours: 11, fov: 38 }); // back
```

## Where it is

- `src/life/carshapes.js`, from "Proton Satria Neo" on. `NEO` is the table with all places, `neoOutside` puts on what lies on the body, `neoSmall` what one only sees near by. `NEO_COLORS` are the
  colours.
- **It has only one door at each side.** That is new: `coupe: true` in the table. The third line of `doors` and `behind` are then no gaps, the side is only put together there. `src/life/carparts.js`
  makes one door for each side and a fixed window behind it, `joints.doors` has one entry, and the garage shows no buttons for rear doors.
- The light on the long side behind the door follows the table of the body also near by (`round` on its pieces), or one would see where it is put together.
- The hinge of a door lies at most 11 cm inside its widest place. That is for this car, whose door is very round. The test in `tests/movingcar.test.js` asks for it, the other cars had it already.
- `tests/neo.test.js` checks size, wheels, lamps, dark lines, the light on the sides, dents and gaps.
- Triangles: 6,810 near, 772 in the middle, 144 far away, and 9,152 with everything that moves.
- **The front goes in** since 29 December 2026, near by and in the form with moving parts, see [Openings in a front](moving-cars.md#openings-in-a-front): an opening in the bumper with two bars and the radiator behind them, at each side a hollow with a round fog lamp, a dark one below it, and a raised badge. **Guessed:** how deep all this is, and what one sees in it. The drawing has only lines. Also the two bars and the lower hollows.

## Sizes

| | In the model | Where from |
| --- | --- | --- |
| Length, width, height | 3.905 m, 1.71 m, 1.42 m | [encycarpedia.com](https://www.encycarpedia.com/proton/06-satria-neo-1-3-hatch) |
| Between the axles, between the wheels | 2.44 m, 1.47 m | the same |
| Tyres | 195/50 R16 | [paultan.org](https://paultan.org/2006/06/16/proton-satria-neo-13-and-16-in-depth/), for the 1.6. The 1.3 has 195/55 R15 |

All other places were measured on [a drawing of the side, the front and the back](https://getoutlines.com/blueprints/12028) at Getoutlines, "Proton Satria Neo 2007", who give the licence CC BY 4.0 for
it. The drawing is not in this repository. The credit stands in [NOTICE.md](../../NOTICE.md) and in `public/licences.txt`.

**The side in the drawing is about 23 cm too short.** Its height, its wheels and the distance between them fit the data sheet, its nose and its tail do not. So everything from 20 cm in front of the front
axle and from 20 cm behind the rear axle on was stretched until the length was right. How the missing length is shared between nose and tail is a guess. In the view from behind everything below the
window stands lower than in the side view. There the heights of the side view were taken.

## Guessed

- **Nose and tail**, as told above, and how round they are: there is no view from above. One photo from the front corner and one from the rear corner would help most here.
- **The lamps:** the drawing has only their outlines. Paultan.org tells of four headlamps with projectors, so there are two round ones at each side. Where the indicator is, and the round lamps inside the tail
  lamps, is made up.
- **The wheels:** paultan.org calls them "turbine", the drawing has plain circles. Ten straight spokes are made up.
- **Which side the flap for the petrol is on:** the drawing shows only the left side, and it is there.
- **The colour of the lower side of the spoiler**, the inside, the engine and the wipers, by eye.
- **How common each colour is.** Orange, red, blue, white and grey are named at paultan.org, the numbers and the shades are by eye.

## Not like the real one

- **Left out on purpose:** the logos and the names. The badge is a plain oval of chrome.
- **Simpler:** the flares around the wheels, the two folds on the bonnet and the line in the shape of a V around the badge are left out. The front of a head lamp has straight edges.
- **Mirrors:** in the drawing they reach no further out than the wheels, and so they do here.
- **Number plate:** blank, like [all of them](wira.md#number-plates).
- **Not built:** the CPS and the R3 with their wider bodies.

## Where it was looked at

On 28 December 2026 in a hidden Chrome without a graphics chip: by day, and by night with lamps, near and from the middle distance, in silver, red and blue, and with doors, windows, bonnet and
tailgate open. It was compared with the drawing, not with a photo. How smooth many of these cars run was not measured.
