# The first Perodua Axia: notes, 28 December 2026

The sixth real car, after the [Bezza](bezza.md), with which it shares its size between the axles: the Perodua Axia of 2014, the hatchback with five doors, as the Standard G with alloy wheels.
It is made in code. No model and no picture of others is in it.

**Why this version and not today's:** the drawing that could be opened shows the Axia of 2014. The Axia of 2023 is another car, longer and wider.

**On the streets only in the jams**, since 28 December 2026: [roads.md](../roads.md#the-cars-in-the-3d-city). The other traffic is switched off (`cars` is 0 in `src/core/settings.js`), and the Axia is not in the lists `MIX` and `PARKED` of
`src/life/traffic.js`. How to bring a car in stands in the note of the [Kancil](kancil.md).

## Look at it

`npm run dev`, then `/dev/garage.html?car=axia` with everything that moves, `/dev/studio.html?m=/dev/cars.js&name=axia` (`axia1` and `axia2`: the simpler forms), or `/dev/fleet.html`.

```js
test.set([{ model: 'axia', x: 0, z: 0, color: 0xaab0b3 }]);
await test.look({ from: [4.2, 1.4, 2.6], to: [0.1, 0.65, 0], hours: 11, fov: 38 }); // front
await test.look({ from: [-4.2, 1.5, 2.6], to: [-0.1, 0.7, 0], hours: 11, fov: 38 }); // back
await test.look({ from: [3.4, 0.8, 0.5], to: [1.3, 0.55, 0], hours: 11, fov: 30 }); // grille, lamps and plate
```

## Where it is

- `src/life/carshapes.js`, from "the first Perodua Axia" on. `AXIA` is the table with all places, `axiaOutside` puts on what lies on the body, `axiaSmall` what one only sees near by.
  `AXIA_COLORS` are the colours.
- New words in the table, for every car that needs them. `sail`: the black corner under the mirror goes on over the front wing. `bordered` may be a surface: here the frame of the rear
  window has the colour of the car.
- `drawing` holds what the Bezza and the Axia both need for their ends: round pieces, bars, the badge, and pieces that are cut at a fold. `paintOf` tells where the paint of a side really lies.
- `src/life/carparts.js` looks for the pieces of a lid in a better way. Before, four pieces of paint stayed in the opening when the tailgate went up. `tests/movingcar.test.js` checks it.
- The middle shape is touchy, as with the [Myvi](myvi.md): a line of `waist` must not run just above the end of a wheel arch, or a triangle of paint covers the arch.
- `tests/axia.test.js` checks size, wheels, lamps, dark lines, the light on the sides, dents and gaps.
- Triangles: 6,521 near, 772 in the middle, 144 far away. With everything that moves 9,602, the limit is 10,000.
- **The front goes in** since 29 December 2026, near by and in the form with moving parts, see [Openings in a front](moving-cars.md#openings-in-a-front): a grille with three slim bars and the badge on them, an opening in the bumper with two bars and the radiator behind them, and at each side a hollow with two bars. **Guessed:** how deep all this is, and what one sees in it. The drawing has only lines.

## Sizes

| | In the model | Where from |
| --- | --- | --- |
| Length, width, height | 3.64 m, 1.62 m, 1.51 m | [paultan.org at the launch](https://paultan.org/2014/09/15/perodua-axia-launched/) and [its data page](https://paultan.org/research/perodua/axia/mk1/advance-1.0-at-2014/) |
| Between the axles | 2.455 m | the same |
| Tyres | 175/65 R14 | the same |

All other places were measured on [a drawing by Getoutlines](https://getoutlines.com/blueprints/27864), licence CC BY 4.0, with the sizes above as the ruler. It shows two versions. The upper
one, without spoiler and fog lamps and with eight spokes, was built. The outlines of the model were laid over it from the side, the front and the back, and lie on it within about 1 cm. The
credit stands in [NOTICE.md](../../NOTICE.md) and in `public/licences.txt`.

The front and the back of the drawing stand 2 cm higher than its side. The heights were taken from the side.

In the middle distance the light on the sides follows the table of the body (`calm` in `src/life/carshapes.js`), not the few big pieces. Before, they made streaks
like dents above the rear wheels. It takes no more triangles.

## Guessed

- **From above:** the drawing has no view from above. How round the corners are in front and at the back was judged from the other three views.
- **The lamps:** where the indicators are, that the lower half of the clear field at the back is the reversing lamp, and the bright bowls behind the glass.
- **Which parts are black:** the grille, the hollows in the front bumper and the corner under the mirror.
- **The inside**, by eye.
- **The colours:** the six names are those of the Standard G at its launch, from [paultan.org](https://paultan.org/2014/09/15/perodua-axia-launched/): white, silver, midnight blue, black, cherry
  blossom, lemongrass green. Their numbers and how common each one is are guesses.

## Not like the real one

- **Left out on purpose:** the logos. The badges are plain ovals of chrome. The lock on the tailgate is left out, too.
- **Number plate:** blank, like [all of them](wira.md#number-plates).
- **The hollow for the rear plate** is only drawn with a dark line. The bumper is smooth there.
- **Simpler:** the grille has three bars, the real one more and thinner ones. Weak devices draw the car from far away like the saloon, as they do with all real cars.
- **Not built:** the versions with spoiler and fog lamps (SE and Advance).

## Where it was looked at

On 28 December 2026 in a hidden Chrome without a graphics chip: by day, and by night with lamps, brakes and indicators, in all three distances, in silver, green, blue, red and white, and with doors,
windows, bonnet and tailgate open. It was compared with the drawing only: no photo of the real car could be opened. How smooth many of these cars run was not measured.
