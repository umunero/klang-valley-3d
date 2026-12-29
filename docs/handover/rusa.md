# The Perodua Rusa: notes, 28 December 2026

The fourteenth real car, and the first van: the Perodua Rusa, built from 1996 to 2007. It is made in code. No model and no picture of others is in it.

**On the streets only in the jams**, since 28 December 2026: [roads.md](../roads.md#the-cars-in-the-3d-city). The other traffic is switched off (`cars` is 0 in `src/core/settings.js`), and the Rusa is not in the lists `MIX` and `PARKED` of
`src/life/traffic.js`. How to bring a car in stands in the note of the [Kancil](kancil.md).

## Look at it

`npm run dev`, then `/dev/garage.html?car=rusa` with everything that moves, `/dev/studio.html?m=/dev/cars.js&name=rusa` (`rusa1` and `rusa2`: the simpler forms), or `/dev/fleet.html`.

```js
test.set([{ model: 'rusa', x: 0, z: 0, color: 0x8d1f24 }]);
await test.look({ from: [4.7, 1.6, 3.3], to: [0.1, 0.9, 0], hours: 11, fov: 38 }); // front
await test.look({ from: [-4.7, 1.7, 3.3], to: [-0.1, 0.9, 0], hours: 11, fov: 38 }); // back
```

## Where it is

- `src/life/carshapes.js`, from "Perodua Rusa" on. `RUSA` is the table with all places, `rusaOutside` puts on what lies on the body, `rusaSmall` what one only sees near by. `RUSA_COLORS` are the
  colours.
- **New for vans**, for every car that needs it:
  - `slide: { out, back }` in the table: the rear doors come out by so much and then go back by so much. Their windows are fixed. `src/life/carmoves.js` moves them.
  - `ends`: the front door ends at this height, above the wheel. The gap between the doors goes on further down.
  - `third`: there is a window behind the rear door, the third of `windows`.
  - `small` in `opens`: only a small lid in front, which opens so far. No engine is drawn below it, only two bottles, because the engine of the Rusa is under the seats.
- `tests/rusa.test.js` checks size, wheels, lamps, dark lines, the light on the sides, dents and gaps. `tests/movingcar.test.js` checks that the doors come out first, slide back at one height and do not
  touch the rear wheels.
- Triangles: 6,544 near, 756 in the middle, 140 far away, and 8,452 with everything that moves.
- **The front goes in** since 29 December 2026, near by and in the form with moving parts, see [Openings in a front](moving-cars.md#openings-in-a-front): an opening in the bumper with three bars and the radiator behind them, the indicators in small hollows above it, a raised badge, and a round bull bar. **Guessed:** how deep all this is, and what one sees in it. The drawing has only lines. Also the three bars.

## Sizes

| | In the model | Where from |
| --- | --- | --- |
| Length, width, height | 3.88 m, 1.56 m, 1.845 m | [Wikipedia](https://en.wikipedia.org/wiki/Perodua_Rusa) |
| Between the axles, between the wheels | 2.08 m, 1.34 m in front and 1.33 m behind | the same |
| Tyres | 185/70 R14 | the same, for the GX. The CX and the EX have 175/70 R13 |

All other places were measured on [a drawing of the side, the front and the back](https://getoutlines.com/blueprints/4060) at Getoutlines, "Perodua Rusa 2004", who give the licence CC BY 4.0 for it. The
drawing is not in this repository. The credit stands in [NOTICE.md](../../NOTICE.md) and in `public/licences.txt`. The drawing is small: one of its dots is about 1.5 cm.

## Guessed

- **The lamps:** the drawing has only their outlines. Where the indicators are, and the clear part of the tail lamps, is made up.
- **The small lid in front:** the drawing has lines there, but does not say what opens. What lies below it is made up.
- **Which side the flap for the petrol is on:** the drawing shows only the left side and has no flap there, so it is on the right.
- **What is black:** the strip along the doors, the rail of the sliding doors and the spoiler. The drawing has no colours.
- **The wheels**, the wipers, the exhaust and the inside, by eye. **The colours** and how common each of them is, too.

## Not like the real one

- **Left out on purpose:** the logos and the names. The badge is a plain oval of chrome.
- **Simpler:** the two fine lines in the lower part of the doors are left out, and the lamps have straight edges. The lower corners of the tailgate are not round.
- **Handles:** that of the sliding door stands upright in the drawing. Here it lies like the others.
- **Seats:** two rows, as in the EX with five seats. The GX has three.
- **Number plate:** blank, like [all of them](wira.md#number-plates).

## Where it was looked at

On 28 December 2026 in a hidden Chrome without a graphics chip: by day, and by night with lamps, near and from the middle distance, in silver, red, blue and white, and with doors, windows, lid and
tailgate open. It was compared with the drawing, not with a photo. How smooth many of these cars run was not measured.
