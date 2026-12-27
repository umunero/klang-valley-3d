# How high the buildings are (27 December 2026)

The owner said: "the building issue, many issue, can know the open map latest update is?" The map of the game is from 22 December 2026, so its age was not the fault. The fault were the heights:
OpenStreetMap knows them for 6 of 100 buildings here, 49,623 of 798,473. For all others the game took a guess from the kind and the size of the building. So towers stood where there are
shops, and shops stood where there are towers. To the question whether the buildings shall get their measured heights the owner answered: **"Fix the heights"**.

## Where the heights come from

Google has measured the buildings of many countries from the pictures of the satellites Sentinel-2: [Open Buildings 2.5D Temporal](https://sites.research.google/gr/open-buildings/temporal),
one map for every year from 2016 to 2023. The game uses 2023, the newest one. One may take it under the ODbL, as the map, or under CC BY 4.0. The game takes the ODbL. The owners have to be
named: this stands in [NOTICE.md](../../NOTICE.md), in `public/licences.txt` and in the game under Help.

What it can do and what not:

- A dot every half metre, but really it is only as sharp as 4 to 10 m. Around a tower everything looks higher, and thin towers look lower.
- Nothing is higher than 100 m. From 94 m on all towers look about the same.
- Tall towers stand some metres beside their outline.
- What was built or pulled down after June 2023 is not in it.

## What the game makes of it

`npm run data:heights` ([scripts/measure-heights.mjs](../../scripts/measure-heights.mjs)) does it with the finished map files, in about a minute and a half. It is a part of `npm run data:build`.

1. **What is known stays.** Heights from OpenStreetMap have a mark in the map files, `KNOWN` in `shared/kinds.js`. The only exceptions are 40 or so buildings whose mark can only be that of their
   lower part: a few floors in the map, but in the middle as high as a tower.
2. **What stands in [fixed-heights.mjs](../../scripts/lib/fixed-heights.mjs) stays, too:** 130 buildings whose fronts were made by hand and end where the building ended. And what `shared/stations.js`
   mends or hides. Whoever makes a front for a building from now on makes it for the measured height. Then the building does not belong into that list.
3. **From measured to real.** `real()` in [measure.mjs](../../scripts/lib/measure.mjs) turns one into the other, with a table made from the 48,000 buildings whose height is known. Houses fit, towers are
   measured too high: 60 m are really 40 m, 90 m are 65 m. Over 98 m it is the usual height of such towers, 101 to 131 m.
4. **Whole floors.** A row of houses or shops gets the same number of floors, as most of its neighbours have. Blocks of flats of the same size on the same ground get the same height, and if the
   map has the height of one of them close by, that one.
5. **Towers on a wide lower part.** The map often draws a mall, a car park or shops with towers on them as one outline. Where the pictures show clearly that a part of it is much higher, that part
   becomes a building of its own: 3,122 towers on 2,295 buildings. What flats stand on is a car park then.
6. **A house, car park or factory as high as a tower** becomes flats or offices. They have other windows.
7. **Nothing grows into the trains.** Below raised tracks, stations, their stairs and flyovers a building stays as low as it was. New towers never stand there.

276,245 buildings have another height now: 9,452 by more than 10 m, 5,254 by more than 20 m, 3,033 by more than 40 m.

## How good it is

Tried with the heights that are known: a quarter of them was hidden, then what the tool found was compared with them, four times, until each had been hidden once.

| Of 49,401 buildings | the old guess | measured |
| --- | --- | --- |
| more than 10 m wrong | 5,400 | 2,029 |
| more than 20 m wrong | 3,830 | 1,062 |
| more than 40 m wrong | 2,468 | 500 |
| lower than 15 m, but shown as a tower of more than 40 m | 474 | 56 |
| higher than 60 m, but shown with less than 30 m | 415 | 53 |

| Real height | how wrong the middle one was with the guess | how wrong it is now |
| --- | --- | --- |
| 5 to 8 m, houses with two floors | 0 m, 68 of 100 were right | 0 m, 92 of 100 are right |
| 14 to 20 m, for example flats with five floors | 4 m | 3 m |
| 20 to 45 m | 12 to 20 m | 6 m |
| 45 to 60 m | 31 m | 8 m |
| 60 to 110 m | 32 to 43 m | 12 to 14 m |
| more than 110 m | 94 m | 39 m, because nothing over 100 m is measured |

In the real map it is better than in this table: there the known heights are not hidden, and most of the highest towers have one.

## What is still wrong

- **Towers over 94 m** without a height in OpenStreetMap have only the usual height. Who knows the real one writes it into OpenStreetMap, or into `TOLD` in `fixed-heights.mjs` with its source.
- **Houses with one floor** often get two: the pictures cannot tell 3.5 m from 6.6 m.
- **What was built after June 2023** has the height of what stood there before, or of the empty ground: then the guess stays, or the smallest one.
- **Houses that are missing** in OpenStreetMap are still missing. Google and Microsoft have outlines of them. The owner was told about this second step, and has not decided it.
- When the map is made anew, `build-tiles.mjs` still goes by the guess when it cuts away what stands in the way of raised tracks and flyovers.

## Doing it again

- `npm run data:fetch -- heights` downloads 400 MB and keeps 108 MB of them in `data/raw/heights/`. In the cloud it works with `NODE_USE_ENV_PROXY=1` before it.
- The tool works only once on the same map files, because it puts new towers into them, and it says so. The files from before are in the commit `6530a88`; the marks of the known heights are
  only in the newer ones.
- `tests/heights.test.js` looks at the table, at a small made-up place, and at the map files: names with their heights, the fronts made by hand, tracks, far towers, rows of houses.
- `skyline.bin`, the towers that one sees from far away, belongs to the heights. The same tool writes it.
- The marks were put into the map files of 22 December 2026 once, by comparing them with OpenStreetMap. From the next `npm run data:build` on `build-tiles.mjs` puts them there.
