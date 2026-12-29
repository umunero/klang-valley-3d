# The Proton Gen-2: notes, 28 December 2026

The ninth real car: the Proton Gen-2, a hatchback with five doors and a long, nearly flat rear window, in the form of its first years (from 2004 on).
It is made in code. No model and no picture of others is in it.

**On the streets only in the jams**, since 28 December 2026: [roads.md](../roads.md#the-cars-in-the-3d-city). The other traffic is switched off (`cars` is 0 in `src/core/settings.js`), and the Gen-2 is not in the lists `MIX` and `PARKED` of
`src/life/traffic.js`. How to bring a car in stands in the note of the [Kancil](kancil.md).

## Look at it

`npm run dev`, then `/dev/garage.html?car=gen2` with everything that moves, `/dev/studio.html?m=/dev/cars.js&name=gen2` (`gen21` and `gen22`: the simpler forms), or `/dev/fleet.html`.

```js
test.set([{ model: 'gen2', x: 0, z: 0, color: 0xaab0b3 }]);
await test.look({ from: [4.2, 1.4, 2.6], to: [0.1, 0.65, 0], hours: 11, fov: 38 }); // front
await test.look({ from: [-4.2, 1.5, 2.6], to: [-0.1, 0.7, 0], hours: 11, fov: 38 }); // back
```

## Where it is

- `src/life/carshapes.js`, from "Proton Gen-2" on. `GEN2` is the table with all places, `gen2Outside` puts on what lies on the body, `gen2Small` what one only sees near by. `GEN2_COLORS`
  are the colours.
- The bonnet is narrow in front. The broad strip beside it belongs to the front wing, which is flatter at the top than the doors: `pinch` does that.
- The rows of the rear window: the first and the last piece between `high` and `low` are paint in the simpler shapes, so there are two rows close together at each end of the glass.
- The round reflectors of the head lamps are pieces of their own with a bright ring, each with its line in `bowls`.
- In the middle distance the light on the sides follows the table of the body, see `calm` and the note of the [Axia](axia.md).
- `tests/gen2.test.js` checks size, wheels, lamps, dark lines, the light on the sides, dents and gaps.
- Triangles: 7,002 near, 764 in the middle, 144 far away. With everything that moves 9,956, the limit is 10,000.
- **The front goes in** since 29 December 2026, near by and in the form with moving parts, see [Openings in a front](moving-cars.md#openings-in-a-front): a grille with two bright bars and the badge on them, an opening in the bumper with a bar and the radiator behind it, round fog lamps in black rings, and a dark slit below each. **Guessed:** how deep all this is, and what one sees in it. The drawing has only lines. Also the bar in the bumper.

## Sizes

| | In the model | Where from |
| --- | --- | --- |
| Length, width, height | 4.31 m, 1.725 m, 1.435 m | [CarsGuide](https://www.carsguide.com.au/proton/gen2/car-dimensions/2005) |
| Between the axles | 2.6 m | the same |
| Tyres | 195/55 R15 | the same |

All other places were measured on two drawings by Getoutlines, licence CC BY 4.0: [the side and the front](https://getoutlines.com/blueprints/12026), and
[the same car from above](https://getoutlines.com/blueprints/28480). Length and axles were the ruler. The side view stands a little slanted: it was set straight, so that both axles are
equally high. It is also about 10 % lower than the data sheet says, so all heights were made bigger by that. The outlines of the model were laid over the drawing and lie on it within about 2 cm.
From the front the drawing has the roof up to 4 cm further in than the view from above has it. The model lies in between. The credit stands in [NOTICE.md](../../NOTICE.md) and in `public/licences.txt`.

## Guessed

- **The back:** no drawing shows it. What one sees from the side and from above is right: the lip, the edge of the tailgate, the outline of the lamps, the step of the bumper. The number plate
  and the badge on the tailgate, what is inside the lamps and the dark strip below are guesses. **A photo of the back would settle that.**
- **The wheels:** the drawings show only empty circles. The five spokes are a guess.
- **The lamps:** where the indicators and the reversing lamps are. The indicator on the front wing is not in the drawings.
- **Which parts are black:** the grille, the opening below the plate, the slits below the fog lamps, the bowls of the handles and the corner under the mirror.
- **The thin upright in the rear windows** is not in the drawings. Without it the glass could only go down 5 cm, because the door gets narrow over the wheel.
- **The flap for the petrol**, the inside and the wipers, by eye.
- **The colours**, their numbers and how common each one is.

## Not like the real one

- **Left out on purpose:** the logos. The badges are plain ovals of chrome.
- **Number plate:** blank, like [all of them](wira.md#number-plates).
- **Simpler:** the two lines along the doors and the second line around the wheel arches are left out. Weak devices draw the car from far away like the saloon, as they do with all real cars.
- **Not built:** the rear spoiler of the dearer ones, and the later front.

## Where it was looked at

On 28 December 2026 in a hidden Chrome without a graphics chip: by day, and by night with lamps, brakes and indicators, near and from the middle distance, in silver, red and blue, and with
doors, windows, bonnet and tailgate open. It was compared with the drawings only: no photo of the real car could be opened. How smooth many of these cars run was not measured.
