# The first Perodua Bezza: notes, 28 December 2026

The fifth real car, after the [Kancil](kancil.md), the [Saga](saga.md), the [Wira](wira.md) and the [Myvi](myvi.md): the Perodua Bezza as it was sold from 2016 to 2019, the small saloon
with four doors, as the 1.3 with fog lamps and alloy wheels. It is made in code. No model and no picture of others is in it.

**Why this version and not today's:** the only true drawing from the front, the side and the back that could be opened shows this one. The Bezza of 2020 has another front and other lamps.

**On the streets only in the jams**, since 28 December 2026: [roads.md](../roads.md#the-cars-in-the-3d-city). The other traffic is switched off (`cars` is 0 in `src/core/settings.js`), and the Bezza is not in the lists `MIX` and `PARKED` of
`src/life/traffic.js`. How to bring a car in stands in the note of the Kancil.

## Look at it

`npm run dev`, then `/dev/garage.html?car=bezza` with everything that moves, `/dev/studio.html?m=/dev/cars.js&name=bezza` (`bezza1` and `bezza2`: the simpler forms), or `/dev/fleet.html`.

```js
test.set([{ model: 'bezza', x: 0, z: 0, color: 0xaab0b3 }]);
await test.look({ from: [4.6, 1.5, 2.6], to: [0.2, 0.65, 0], hours: 11, fov: 38 }); // front
await test.look({ from: [-4.6, 1.6, 2.6], to: [-0.2, 0.65, 0], hours: 11, fov: 38 }); // back
await test.look({ from: [-3.6, 0.9, 1.9], to: [-1.75, 0.6, 0.4], hours: 11, fov: 30 }); // lamp and bumper at the back
```

## Where it is

- `src/life/carshapes.js`, from "the first Perodua Bezza" on. `BEZZA` is the table with all places, `bezzaOutside` puts on lamps, plates, badges, handles and mirrors, `bezzaSmall` what one
  only sees near by. `BEZZA_COLORS` are the colours.
- `grips` makes the handles of the Myvi and of the Bezza. It was cut out of the Myvi, which did not change by it.
- `bar`, the upright in the window of the rear door, needs its corners in this order: lower rear, lower front, upper front, upper rear. The moving window reads them that way.
- `tests/bezza.test.js` checks size, wheels, lamps, dark lines, the light on the sides, dents and gaps. `tests/movingcar.test.js` checks the parts that move.
- Triangles: 6,682 near, 776 in the middle, 142 far away. With everything that moves 9,838, the limit is 10,000.
- **The front goes in** since 29 December 2026, near by and in the form with moving parts, see [Openings in a front](moving-cars.md#openings-in-a-front): a grille with two bright bars and the badge on them, an opening in the bumper with two black bars and the radiator behind them, and at each side a hollow with two bars and the fog lamp. **Guessed:** how deep all this is, and what one sees in it. The drawing has only lines. Also which bars are bright.

## Sizes

| | In the model | Where from |
| --- | --- | --- |
| Length, width, height | 4.17 m, 1.62 m, 1.525 m | [Wikipedia](https://en.wikipedia.org/wiki/Perodua_Bezza) and [paultan.org](https://paultan.org/research/perodua/bezza/d42l/1.3-x-2026/) (later car, same body) |
| Between the axles | 2.455 m | the same |
| Tyres | 175/65 R14 | the same, and the wheels of the drawing fit |

All other places were measured on [a drawing by Getoutlines](https://getoutlines.com/blueprints/27865), licence CC BY 4.0, with the sizes above as the ruler. The outlines of the model
were laid over it from the side, the front and the back, and lie on it. The credit stands in [NOTICE.md](../../NOTICE.md) and in `public/licences.txt`.

In the middle distance the light on the sides follows the table of the body (`calm` in `src/life/carshapes.js`), not the few big pieces. Before, they made streaks
like dents above the rear wheels. It takes no more triangles.

## Guessed

- **From above:** the drawing has no view from above. How round the corners are in front and at the back was judged from the other three views.
- **The indicators** in the lamps, in front and at the back, and the bright bowls behind the clear glass.
- **The inside**, by eye.
- **The colours** and how common each one is: white, silver, grey, blue and red.
- **The fin** on the roof is black. Its colour cannot be seen in a drawing.
- **The rims** have the pattern of the drawing. Hub and bolts are simpler.

## Not like the real one

- **Left out on purpose:** the logos. The badges are plain ovals of chrome.
- **Number plate:** blank, like [all of them](wira.md#number-plates).
- **Simpler:** the fog lamps shine together with the head lamps. Weak devices draw the car from far away like the saloon, as they do with all real cars.

## Where it was looked at

On 28 December 2026 in a hidden Chrome without a graphics chip: by day, and by night with lamps, brakes and indicators, in all three distances, in silver, blue and red.
It was compared with the drawing only: no photo of the real car could be opened. How smooth many of these cars run was not measured.
