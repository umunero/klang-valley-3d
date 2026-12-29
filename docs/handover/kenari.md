# The Perodua Kenari: notes, 28 December 2026

The twelfth real car: the Perodua Kenari, a small and very tall car with five doors, built from 2000 to 2009. This is the form of 2003 and later, with two round lamps at each side of the
grille. It is made in code. No model and no picture of others is in it.

**On the streets only in the jams**, since 28 December 2026: [roads.md](../roads.md#the-cars-in-the-3d-city). The other traffic is switched off (`cars` is 0 in `src/core/settings.js`), and the Kenari is not in the lists `MIX` and `PARKED` of
`src/life/traffic.js`. How to bring a car in stands in the note of the [Kancil](kancil.md).

## Look at it

`npm run dev`, then `/dev/garage.html?car=kenari` with everything that moves, `/dev/studio.html?m=/dev/cars.js&name=kenari` (`kenari1` and `kenari2`: the simpler forms), or `/dev/fleet.html`.

```js
test.set([{ model: 'kenari', x: 0, z: 0, color: 0xaab0b3 }]);
await test.look({ from: [4.2, 1.5, 2.6], to: [0.1, 0.75, 0], hours: 11, fov: 38 }); // front
await test.look({ from: [-4.2, 1.6, 2.6], to: [-0.1, 0.8, 0], hours: 11, fov: 38 }); // back
```

## Where it is

- `src/life/carshapes.js`, from "Perodua Kenari" on. `KENARI` is the table with all places, `kenariOutside` puts on what lies on the body, `kenariSmall` what one only sees near by.
  `KENARI_COLORS` are the colours.
- **The tailgate opens to the side.** It turns around its right edge and swings out behind the car. That is new: `side: true` in the line `opens` of the table, `joints.lid` in
  `src/life/carparts.js`, and `bonesOf()` in `src/life/carmoves.js`. `tests/movingcar.test.js` checks that it swings out and does not go up. The spoiler stays on the roof.
- The black bands of the bumpers are a `hole` without `deep`: it only paints the band. In front, near by, it stands out by 1 cm (`kenariFront`).
- `tests/kenari.test.js` checks size, wheels, lamps, dark lines, the light on the sides, dents and gaps.
- Triangles: 6,702 near, 772 in the middle, 138 far away, and 9,634 with everything that moves.
- **The front goes in** since 29 December 2026, near by and in the form with moving parts, see [Openings in a front](moving-cars.md#openings-in-a-front): a grille with two bright bars and the badge on them, below the black band an opening with two bars and the radiator behind them, and at each side a hollow with the indicator. **Guessed:** how deep all this is, and what one sees in it. The drawing has only lines. Also the two bars in the bumper, and how far the band stands out.

## Sizes

| | In the model | Where from |
| --- | --- | --- |
| Length, width, height | 3.46 m, 1.475 m, 1.66 m | [auto-data.net](https://www.auto-data.net/en/perodua-kenari-1.0i-12v-56hp-5094), which has 1.665 m for the height. [Wikipedia](https://en.wikipedia.org/wiki/Perodua_Kenari) has 1.50 m for the width and 1.66 m for the height |
| Between the axles | 2.36 m | the same |
| Between the wheels | 1.30 m | auto-data.net. It has 1.26 m for the rear, here both are the same |
| Tyres | 165/55 R14 | a guess: Wikipedia only says that the new ones of 2003 had 14 inch alloy wheels |

All other places were measured on [a drawing of the side, the front, the back and from above](https://getoutlines.com/blueprints/4058) at Getoutlines, "Perodua Kenari 2004", who give the licence CC BY 4.0
for it. The drawing is not in this repository. The credit stands in [NOTICE.md](../../NOTICE.md) and in `public/licences.txt`. The drawing is small: a line in it is about 1.5 cm wide, so
no place is better known than that.

That the tailgate opens to the side stands in [a report of an owner](https://www.parkers.co.uk/perodua/kenari/estate-2000/10-gx-5d/owner-reviews/2723/). The drawing fits: its handle is at the left
edge.

## Guessed

- **How far the tailgate opens:** 86 degrees, that the spoiler belongs to the roof, and that its slanted lower side is black. From behind one sees mostly that side.
- **The lamps:** the drawing has only their outlines. Which part of the tail lamp is amber or clear, that the lamps in the rear bumper are red, and that the front indicators sit in the hollows of the bumper.
- **What is black:** the bands on the bumpers, the strips on the doors and the grille are thick lines in the drawing.
- **The wheels:** the drawing has plain circles. Six spokes are made up.
- **How round the body is** between the views, the inside, the engine and the wipers, by eye.
- **The colours.** Only a red is known by its name, "Mistik Red". The others and how common each is are by eye.

## Not like the real one

- **Left out on purpose:** the logos and the names. The badge is a plain oval of chrome.
- **Simpler:** each head lamp is one piece with four corners, in the drawing its edge follows the two round lamps. The small window behind the rear door is dark, one does not look through it.
- **Number plate:** blank, like [all of them](wira.md#number-plates).
- **Not built:** the first form from 2000 to 2003 with other lamps.

## Where it was looked at

On 28 December 2026 in a hidden Chrome without a graphics chip: by day, and by night with lamps, near and from the middle distance, in silver, red and blue, and with doors, windows, bonnet and
tailgate open. It was compared with the drawing, not with a photo. How smooth many of these cars run was not measured.
