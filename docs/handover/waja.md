# The Proton Waja: notes, 28 December 2026

The tenth real car: the Proton Waja, a saloon with four doors, in the form of its later years with the V in the grille. In Britain it was sold as Impian.
It is made in code. No model and no picture of others is in it.

**On the streets only in the jams**, since 28 December 2026: [roads.md](../roads.md#the-cars-in-the-3d-city). The other traffic is switched off (`cars` is 0 in `src/core/settings.js`), and the Waja is not in the lists `MIX` and `PARKED` of
`src/life/traffic.js`. How to bring a car in stands in the note of the [Kancil](kancil.md).

## Look at it

`npm run dev`, then `/dev/garage.html?car=waja` with everything that moves, `/dev/studio.html?m=/dev/cars.js&name=waja` (`waja1` and `waja2`: the simpler forms), or `/dev/fleet.html`.

```js
test.set([{ model: 'waja', x: 0, z: 0, color: 0xaab0b3 }]);
await test.look({ from: [4.7, 1.4, 2.6], to: [0.1, 0.65, 0], hours: 11, fov: 38 }); // front
await test.look({ from: [-4.7, 1.5, 2.6], to: [-0.1, 0.7, 0], hours: 11, fov: 38 }); // back
```

## Where it is

- `src/life/carshapes.js`, from "Proton Waja" on. `WAJA` is the table with all places, `wajaOutside` puts on what lies on the body, `wajaSmall` what one only sees near by. `WAJA_COLORS`
  are the colours.
- One cannot look through the small window behind the rear door: it is a black rim and a dark pane on the body (`BLIND`).
- The head stands at 1.16 m (`head`). A little higher, and the test from the seat of the driver finds paint in the corner of the windscreen.
- In the middle distance the light on the sides follows the table of the body, see `calm` and the note of the [Axia](axia.md).
- `tests/waja.test.js` checks size, wheels, lamps, dark lines, the light on the sides, dents and gaps.
- Triangles: 6,854 near, 756 in the middle, 144 far away. With everything that moves 9,824, the limit is 10,000.
- **The front goes in** since 29 December 2026, near by and in the form with moving parts, see [Openings in a front](moving-cars.md#openings-in-a-front): a grille with six bright bars and the V with the badge before them, an opening in the bumper with two bars and the radiator behind them, and at each side a hollow with the indicator and the fog lamp. **Guessed:** how deep all this is, and what one sees in it. The drawing has only lines. Also the two bars in the bumper, and that indicator and fog lamp share a hollow.

## Sizes

| | In the model | Where from |
| --- | --- | --- |
| Length, width, height | 4.465 m, 1.74 m, 1.42 m | [CarsGuide](https://www.carsguide.com.au/proton/waja/car-dimensions/2001) |
| Between the axles | 2.6 m | the same |
| Tyres | 195/55 R15 | the same |

All other places were measured on one drawing by Getoutlines, licence CC BY 4.0: [side, front and back](https://getoutlines.com/blueprints/12027), there called "Proton Impian 2007".
Length and axles were the ruler. The outlines of the model were laid over the drawing and lie on it within about 2 cm. The credit stands in [NOTICE.md](../../NOTICE.md) and in
`public/licences.txt`.

## Guessed

- **From above:** no drawing shows it. How round the front, the back and the sides are is a guess.
- **The wheels:** the drawing shows only empty circles. The spokes are a guess.
- **The lamps:** their outlines are in the drawing. What is inside is a guess: the round reflectors in front, and which part of the back lamp is amber, white or red.
- **Which parts are black:** the grille, the opening below the plate and the corner under the mirror.
- **The inside, the engine and the wipers**, by eye. The flap for the petrol is where the drawing has it.
- **The colours**, their numbers and how common each one is.

## Not like the real one

- **Left out on purpose:** the logos. The badge in the V is a plain oval of chrome.
- **Number plate:** blank, like [all of them](wira.md#number-plates).
- **Simpler:** the V ends at the edge of the bonnet. In the drawing its two folds run on up the bonnet. The frame around the rear number plate is left out. Weak devices draw the car from
  far away like the saloon, as they do with all real cars.
- **Not built:** the first form of 2000.

## Where it was looked at

On 28 December 2026 in a hidden Chrome without a graphics chip: by day, and by night with lamps, brakes and indicators, near and from the middle distance, in silver, red and blue, and with
doors, windows, bonnet and boot open. It was compared with the drawing only: no photo of the real car could be opened. How smooth many of these cars run was not measured.
