# The Perodua Viva: notes, 28 December 2026

The seventh real car: the Perodua Viva of 2007, the small hatchback with five doors that came after the [Kancil](kancil.md). It is made in code. No model and no picture of others is in it.

**On the streets only in the jams**, since 28 December 2026: [roads.md](../roads.md#the-cars-in-the-3d-city). The other traffic is switched off (`cars` is 0 in `src/core/settings.js`), and the Viva is not in the lists `MIX` and `PARKED` of
`src/life/traffic.js`. How to bring a car in stands in the note of the [Kancil](kancil.md).

## Look at it

`npm run dev`, then `/dev/garage.html?car=viva` with everything that moves, `/dev/studio.html?m=/dev/cars.js&name=viva` (`viva1` and `viva2`: the simpler forms), or `/dev/fleet.html`.

```js
test.set([{ model: 'viva', x: 0, z: 0, color: 0xaab0b3 }]);
await test.look({ from: [4.2, 1.4, 2.6], to: [0.1, 0.65, 0], hours: 11, fov: 38 }); // front
await test.look({ from: [-4.2, 1.5, 2.6], to: [-0.1, 0.7, 0], hours: 11, fov: 38 }); // back
```

## Where it is

- `src/life/carshapes.js`, from "Perodua Viva" on. `VIVA` is the table with all places, `vivaOutside` puts on what lies on the body, `vivaSmall` what one only sees near by. `VIVA_COLORS`
  are the colours.
- New for every car that needs it: `vault` (the windscreen is not flat from below to above), `flaps` (handles that are a flap in an oval bowl). `spoiler` came out of the Myvi, `rearGlass`
  out of the Axia, so that others can use them.
- The bumper joins the wing at the front with a slanting line. At the back it has a straight upper edge, so `joints` is empty there.
- In the middle distance the light on the sides follows the table of the body, see `calm` and the note of the [Axia](axia.md).
- `tests/viva.test.js` checks size, wheels, lamps, dark lines, the light on the sides, dents and gaps.
- Triangles: 6,746 near, 758 in the middle, 144 far away. With everything that moves 9,692, the limit is 10,000.
- **The front goes in** since 29 December 2026, near by and in the form with moving parts, see [Openings in a front](moving-cars.md#openings-in-a-front): a grille with a bright bar below a painted panel, which hangs down behind the badge, an opening in the bumper with a bar and the radiator behind it, and at each side a hollow. **Guessed:** how deep all this is, and what one sees in it. The drawing has only lines. Also that the bar in the bumper has the colour of the car.

## Sizes

| | In the model | Where from |
| --- | --- | --- |
| Length, width | 3.575 m, 1.475 m | [Wikipedia](https://en.wikipedia.org/wiki/Perodua_Viva), [auto-data.net](https://auto-data.net/en/perodua-viva-1.0l-r4-16v-61hp-29) |
| Height | 1.513 m, without the aerial | measured on the drawing. The data sheets say 1.53 m |
| Between the axles | 2.39 m | the same as the length |
| Tyres | 165/55 R14 | the size of the wheel in the drawing. The numbers are a guess that fits it |

All other places were measured on [a drawing by Getoutlines](https://getoutlines.com/blueprints/12024), licence CC BY 4.0, with length and axles as the ruler. The outlines of the model were laid
over it from the side, the front and the back, and lie on it within about 1 to 2 cm. The credit stands in [NOTICE.md](../../NOTICE.md) and in `public/licences.txt`.

## Guessed

- **From above:** the drawing has no view from above. How round the corners are in front and at the back was judged from the other three views.
- **The wheels:** the drawing shows only empty circles. The seven spokes are a guess.
- **The lamps:** where the indicators and the reversing lamp are, and the bright bowls behind the glass.
- **Which parts are black:** the grille, the hollows in the front bumper, the hollow of the rear plate, the bowls of the handles and the corner under the mirror. That the pillar between the
  doors has the colour of the car is a guess, too.
- **The flap for the petrol:** the drawing has none. Its place and size are a guess.
- **The mirrors** are drawn only from the front and the back. How far in front they stand is a guess.
- **The inside**, by eye.
- **The colours:** the seven names are those of 2007, from [paultan.org](https://paultan.org/2007/09/17/2-new-colours-for-the-perodua-viva): ivory white, glittering silver, passion red, pearl
  jade, tropical green, ebony black, sapphire blue. Their numbers and how common each one is are guesses.

## Not like the real one

- **Left out on purpose:** the logos. The badges are plain ovals of chrome.
- **Number plate:** blank, like [all of them](wira.md#number-plates).
- **Simpler:** two fine lines run along the doors below the windows, and a third one lower down. In the model the doors are only folded there a little. Weak devices draw the car from far away
  like the saloon, as they do with all real cars.
- **Not built:** the Viva Elite and the later front.

## Where it was looked at

On 28 December 2026 in a hidden Chrome without a graphics chip: by day, and by night with lamps, brakes and indicators, near and from the middle distance, in silver, red, blue and white, and with
doors, windows, bonnet and tailgate open. It was compared with the drawing only: no photo of the real car could be opened. How smooth many of these cars run was not measured.
