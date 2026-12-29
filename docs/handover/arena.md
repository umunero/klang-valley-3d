# The Proton Arena: notes, 28 December 2026

The fifteenth real car, and the first pick-up: the Proton Arena, built from 2002 to 2009. In Australia it was called Jumbuck. It is made in code. No model and no picture of others is in it.

**On the streets only in the jams**, since 28 December 2026: [roads.md](../roads.md#the-cars-in-the-3d-city). The other traffic is switched off (`cars` is 0 in `src/core/settings.js`), and the Arena is not in the lists `MIX` and `PARKED` of
`src/life/traffic.js`. How to bring a car in stands in the note of the [Kancil](kancil.md).

## Look at it

`npm run dev`, then `/dev/garage.html?car=arena` with everything that moves, `/dev/studio.html?m=/dev/cars.js&name=arena` (`arena1` and `arena2`: the simpler forms), or `/dev/fleet.html`.

```js
test.set([{ model: 'arena', x: 0, z: 0, color: 0x1f3f86 }]);
await test.look({ from: [4.9, 1.7, 3.2], to: [0.1, 0.65, 0], hours: 11, fov: 38 }); // front
await test.look({ from: [-4.7, 2.4, 3.4], to: [-0.4, 0.7, 0], hours: 11, fov: 38 }); // back, one looks into the bed
```

## Where it is

- `src/life/carshapes.js`, from "Proton Arena" on. `ARENA` is the table with all places, `arenaOutside` puts on what lies on the body, `arenaSmall` what one only sees near by. `ARENA_COLORS` are the
  colours. It has one door at each side, as the [Satria Neo](satria-neo.md) (`coupe`).
- **New for pick-ups**, for every car that needs it: `bed` in the table. `from` and `to` are the rows of the ribbon between which it is open, `floor` is the height of its floor, `boxes` and `high`
  say where the boxes over the wheels begin and how high they are. `bedOf()` draws it at all three distances.
- With `bed` the lid is a tailgate that **folds down** around its lower edge (`coversOf()` in `src/life/carparts.js`). In `opens` its rows are told from below.
- `bench: [null, …]`: there is no rear seat.
- `tests/arena.test.js` checks size, wheels, lamps, dark lines, the light on the sides, dents and gaps, and that the bed is open and deep. `tests/movingcar.test.js` checks that the tailgate lies flat when
  it is open and does not touch the bumper.
- The edge of the bonnet runs down beside the head lamp in a slanted line, see `opens`. For that `shares` moves the two points on the round corner in one row of the ribbon: the gap has to go through them.
- Triangles: 6,418 near, 776 in the middle, 144 far away, and 8,366 with everything that moves.
- **The front goes in** since 29 December 2026, near by and in the form with moving parts, see [Openings in a front](moving-cars.md#openings-in-a-front): a grille in three parts with two bright bars and the badge in the middle, an opening in the bumper with two bars and the radiator behind them, and fog lamps with a reflector in black rings. **Guessed:** how deep all this is, and what one sees in it. The drawing has only lines. Also the two bars in the bumper.

## Sizes

| | In the model | Where from |
| --- | --- | --- |
| Length, width, height | 4.455 m, 1.69 m, 1.42 m | [Wikipedia](https://en.wikipedia.org/wiki/Proton_Arena) |
| Between the axles | 2.6 m | the same |
| Tyres | 185/60 R15 | the same. Others have 175/70 R14 |

All other places were measured on [a drawing of the side, the front and the back](https://getoutlines.com/blueprints/1933) at Getoutlines, "Proton Jumback 2005", who give the licence CC BY 4.0 for it. The
drawing is not in this repository. The credit stands in [NOTICE.md](../../NOTICE.md) and in `public/licences.txt`. Its side is 4 cm shorter than the real car, and 2 cm were added at each end.

## Guessed

- **The back of the cabin:** the drawing shows it only from behind. How far forward its window stands was taken from the side, where the bed begins.
- **The bed:** the boxes over the wheels, the ribs on its floor and its colour are made up.
- **The lamps:** the drawing has their outlines, and four round ones in each tail lamp. Which of them is amber, red or clear is made up, and also where the front indicator is.
- **Which side the flap for the petrol is on:** the drawing shows only the left side and has no flap there, so it is on the right.
- **Where the number plates are**, the exhaust, the inside and the engine, by eye. **The colours** and how common each of them is, too.

## Not like the real one

- **The bed is a little smaller:** 1.53 m long, 1.31 m wide and 0.38 m deep. Wikipedia gives 1.636, 1.349 and 0.415 m.
- **Left out on purpose:** the logos and the names. The badge is a plain oval of chrome.
- **Simpler:** the wide flares over the rear wheels, the line below the edge of the bed, and the folds on the bonnet are left out. The head lamps have straight edges.
- **Not built:** the spare wheel below the bed, and covers for the bed.
- **Number plate:** blank, like [all of them](wira.md#number-plates).

## Where it was looked at

On 28 December 2026 in a hidden Chrome without a graphics chip: by day, and by night with lamps, near and from the middle distance, in silver, red, blue and white, and with doors, windows, bonnet and
tailgate open. It was compared with the drawing, not with a photo. How smooth many of these cars run was not measured. On 29 December 2026 again, after small repairs at the bonnet, the grille and the
front bumper.
