# The Proton Inspira: notes, 28 December 2026

The eleventh real car: the Proton Inspira, a saloon with four doors, built from 2010 to 2015. It is close to the Mitsubishi Lancer of that time.
It is made in code. No model and no picture of others is in it.

**On the streets only in the jams**, since 28 December 2026: [roads.md](../roads.md#the-cars-in-the-3d-city). The other traffic is switched off (`cars` is 0 in `src/core/settings.js`), and the Inspira is not in the lists `MIX` and `PARKED` of
`src/life/traffic.js`. How to bring a car in stands in the note of the [Kancil](kancil.md).

## Look at it

`npm run dev`, then `/dev/garage.html?car=inspira` with everything that moves, `/dev/studio.html?m=/dev/cars.js&name=inspira` (`inspira1` and `inspira2`: the simpler forms), or `/dev/fleet.html`.

```js
test.set([{ model: 'inspira', x: 0, z: 0, color: 0x7d1a24 }]);
await test.look({ from: [4.7, 1.4, 2.6], to: [0.1, 0.65, 0], hours: 11, fov: 38 }); // front
await test.look({ from: [-4.7, 1.5, 2.6], to: [-0.1, 0.7, 0], hours: 11, fov: 38 }); // back
```

## Where it is

- `src/life/carshapes.js`, from "Proton Inspira" on. `INSPIRA` is the table with all places, `inspiraOutside` puts on what lies on the body, `inspiraSmall` what one only sees near by.
  `INSPIRA_COLORS` are the colours.
- The head lamps go over folds of the nose, so they are cut there, see [clean edges](moving-cars.md#clean-edges).
- The tail lamps go on over the boot lid. The clear lamp there is a plain bright round piece: a reflector under glass (`bowls`) cannot move with the lid.
- The pillar between the doors is black: two thin strips on the doors, beside the gap.
- In the middle distance the light on the sides follows the table of the body, see `calm` and the note of the [Axia](axia.md).
- `tests/inspira.test.js` checks size, wheels, lamps, dark lines, the light on the sides, dents and gaps.
- Triangles: 6,884 near, 768 in the middle, 144 far away. With everything that moves 9,956, the limit is 10,000.
- **The front goes in** since 29 December 2026, near by and in the form with moving parts, see [Openings in a front](moving-cars.md#openings-in-a-front): a grille in a raised frame of chrome, with a bright bar and the badge on it, an opening in the bumper with two bars and the radiator behind them, and at each side a hollow with two bars and the fog lamp. **Guessed:** how deep all this is, and how many bars the lower openings have.
- Far away the wheels of all cars are drawn 4 % bigger. The test for that allowed 12 mm; for wheels as big as these it now allows 4 %.

## Sizes

| | In the model | Where from |
| --- | --- | --- |
| Length, width, height | 4.57 m, 1.76 m, 1.49 m | [paultan.org](https://paultan.org/research/proton/inspira/mk1-/2.0-premium-2014/), [Wikipedia](https://en.wikipedia.org/wiki/Proton_Inspira) |
| Between the axles | 2.635 m | the same |
| Tyres | 205/60 R16 | the wheels were measured on the picture. That this is the size of the first ones is a guess: the page above has 215/50 R17 for 2014, which is as big |

All other places were measured on [a picture of the side, the front and the back](https://getoutlines.com/blueprints/17549) at Getoutlines, who give the licence CC BY 4.0 for it. It is not a drawing
like those of the other cars, it looks like a photo made for advertising. So only places were measured. The picture is not in this repository, and nothing was painted from it.
The credit stands in [NOTICE.md](../../NOTICE.md) and in `public/licences.txt`.

A photo makes what is near bigger. So for each side it was worked out where the camera stood, and the model was drawn from there over the picture. Lamps, windows, doors, grille and wheels lie on it
within about 2 cm. From behind, the roof and the sides are up to about 3 cm wider in the model than in the picture, from the front they fit: the model lies in between.

## Guessed

- **From above:** no picture shows it. How round the front and the back are was worked out from the side and the front together.
- **The indicator at the back:** which part of the lamp is amber.
- **The line between the rear bumper and the wing:** it is hard to see in the picture.
- **The inside, the engine and the wipers**, by eye. In the picture the wipers lie lower.
- **How common each colour is.** Red, white, silver, black, brown and grey are named on Wikipedia, their numbers are by eye.

## Not like the real one

- **Left out on purpose:** the logos, the name on the boot lid and the numbers of the engine. The badges are plain ovals of chrome.
- **Number plate:** blank, like [all of them](wira.md#number-plates).
- **Simpler:** the folds of the front bumper beside the number plate, the broad flares around the wheels and the skirts below the doors are left out. The indicator on
  the front wing is amber instead of clear. There is no aerial. Weak devices draw the car from far away like the saloon, as they do with all real cars.
- **Not built:** the form with the big wing on the boot.

## Where it was looked at

On 28 December 2026 in a hidden Chrome without a graphics chip: by day, and by night with lamps, brakes and indicators, near and from the middle distance, in silver, red and blue, and with
doors, windows, bonnet and boot open. How smooth many of these cars run was not measured.
