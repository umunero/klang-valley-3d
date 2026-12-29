# The Proton Savvy: notes, 28 December 2026

The eighth real car: the Proton Savvy of 2005, a small hatchback with five doors. It is the version before the new front of January 2007: with a V in the grille.
It is made in code. No model and no picture of others is in it.

**On the streets only in the jams**, since 28 December 2026: [roads.md](../roads.md#the-cars-in-the-3d-city). The other traffic is switched off (`cars` is 0 in `src/core/settings.js`), and the Savvy is not in the lists `MIX` and `PARKED` of
`src/life/traffic.js`. How to bring a car in stands in the note of the [Kancil](kancil.md).

## Look at it

`npm run dev`, then `/dev/garage.html?car=savvy` with everything that moves, `/dev/studio.html?m=/dev/cars.js&name=savvy` (`savvy1` and `savvy2`: the simpler forms), or `/dev/fleet.html`.

```js
test.set([{ model: 'savvy', x: 0, z: 0, color: 0xaab0b3 }]);
await test.look({ from: [4.2, 1.4, 2.6], to: [0.1, 0.65, 0], hours: 11, fov: 38 }); // front
await test.look({ from: [-4.2, 1.5, 2.6], to: [-0.1, 0.7, 0], hours: 11, fov: 38 }); // back
```

## Where it is

- `src/life/carshapes.js`, from "Proton Savvy" on. `SAVVY` is the table with all places, `savvyOutside` puts on what lies on the body, `savvySmall` what one only sees near by. `SAVVY_COLORS`
  are the colours.
- New for every car that needs it: `step` (the lower edge of the front window is not straight), `spokes` (simple alloy wheels, the Viva has them, too), a rear door may be without `bar`, and `crease` in
  the table of a bumper: the level where a step ends that runs along the whole bumper. Its edge stays sharp all the way.
- The body is wider around the wheels. A few points in `pinch` do that, without the lines that the flares of the [Myvi](myvi.md) need.
- The tail lamps reach far in, so the tailgate gets narrower there. The rows of the ribbon follow that.
- In the middle distance the light on the sides follows the table of the body, see `calm` and the note of the [Axia](axia.md).
- `tests/savvy.test.js` checks size, wheels, lamps, dark lines, the light on the sides, dents and gaps.
- Triangles: 6,620 near, 778 in the middle, 144 far away. With everything that moves 9,580, the limit is 10,000.
- **The front goes in** since 29 December 2026, near by and in the form with moving parts, see [Openings in a front](moving-cars.md#openings-in-a-front): a grille with two black bars, a bright one along its lower edge and the V with the badge before it, an opening in the bumper with a bar and the radiator behind it, and round fog lamps in black rings. **Guessed:** how deep all this is, and what one sees in it. The drawing has only lines. Also the bar in the bumper.

## Sizes

| | In the model | Where from |
| --- | --- | --- |
| Length, width, height | 3.71 m, 1.643 m, 1.48 m | [Wikipedia](https://en.wikipedia.org/wiki/Proton_Savvy) |
| Between the axles | 2.395 m | the same |
| Tyres | 165/60 R14 | the same |

All other places were measured on [a drawing by Getoutlines](https://getoutlines.com/blueprints/12029), licence CC BY 4.0, with length and axles as the ruler.
The drawing is 5 % higher than the data sheet says. So all heights were made smaller by that. The outlines of the model were laid
over it from the side, the front and the back, and lie on it within about 1 to 2 cm. The credit stands in [NOTICE.md](../../NOTICE.md) and in `public/licences.txt`.

## Guessed

- **From above:** the drawing has no view from above. How round the corners are in front and at the back was judged from the other three views.
- **The wheels:** the drawing shows only empty circles. The five spokes are a guess.
- **The lamps:** where the indicators and the reversing lamps are, and the bright bowls behind the glass. The indicator on the front wing is not in the drawing.
- **The line between front bumper and wing** is not in the drawing. It was put from the corner of the lamp to the wheel arch.
- **Which parts are black:** the grille, the opening below the plate, the hollows at the back, the bowls of the handles and the corner under the mirror.
- **The front plate:** its place. The drawing has none there.
- **The mirrors** are drawn only from the front and the back. How far in front they stand is a guess.
- **The inside** and the wipers, by eye.
- **The colours:** orange and silver were named with the new front of 2007, see [Wikipedia](https://en.wikipedia.org/wiki/Proton_Savvy). The others, the numbers and how common each one is are guesses.

## Not like the real one

- **Left out on purpose:** the logos. The badges are plain ovals of chrome.
- **Number plate:** blank, like [all of them](wira.md#number-plates).
- **Simpler:** the drawing has one line between the windows of the two doors, the model a slim pillar in the colour of the car. A second line around the wheel arches is left out. Weak devices
  draw the car from far away like the saloon, as they do with all real cars.
- **Not built:** the front of 2007, the Zerokit and the Lite.

## Where it was looked at

On 28 December 2026 in a hidden Chrome without a graphics chip: by day, and by night with lamps, brakes and indicators, near and from the middle distance, in silver, orange and blue, and with
doors, windows, bonnet and tailgate open. It was compared with the drawing only: no photo of the real car could be opened. How smooth many of these cars run was not measured.
