# How high the buildings are (28 December 2026)

The owner said: "the building issue, many issue, can know the open map latest update is?" The map of the game is from 22 December 2026, so its age was not the fault. The fault were the heights:
OpenStreetMap knows them for 6 of 100 buildings here, 49,777 of 798,473. For all others the game took a guess from the kind and the size of the building. So towers stood where there are
shops, and shops stood where there are towers. The owner answered: **"Fix the heights"**. Two sessions did that at the same time. On 28 December the owner said: **"keep using the real height"**.
So there is one way now, and the real heights come first.

## Three sources, the first one counts most

1. **Published heights:** [towers.json](../../scripts/heights/towers.json), 76 towers, each with its height or its number of floors and the page where that stands.
2. **OpenStreetMap:** 49,777 buildings. They have a mark in the map files, `KNOWN` in `shared/kinds.js`, and stay as they are. The only exceptions are 28 buildings whose mark can only be that of
   their lower part: a few floors in the map, but their middle looks as high as a tower, and no larger known tower touches them.
3. **Satellites, for all the rest:** Google has measured the buildings of many countries from the pictures of the satellites Sentinel-2:
   [Open Buildings 2.5D Temporal](https://sites.research.google/gr/open-buildings/temporal). The game uses the year 2023, the newest one. One may take it under the ODbL, as the map, or under CC BY 4.0.
   The game takes the ODbL. The owners have to be named: this stands in [NOTICE.md](../../NOTICE.md), in `public/licences.txt` and in the game under Help.

What the satellites can do and what not:

- A dot every half metre, but really it is only as sharp as 4 to 10 m. Around a tower everything looks higher, and thin towers look lower.
- Nothing is higher than 100 m. From 94 m on all towers look about the same.
- All of it lies 3.6 m too far west and 4.2 m too far north. The tool moves it back (`BESIDE` in [heights.mjs](../../scripts/lib/heights.mjs)).
- Tall towers lean: their top stands up to 20 m beside their outline, most of them to the east, but each one differently. So there is no common correction.
- What was built or pulled down after June 2023 is not in it.

## A new published height

Add the tower to `scripts/heights/towers.json`, with `floors` or `metres` and with the page as `source`, then `npm run data:heights` (a few seconds, it needs no pictures of the satellites and can be
done as often as one likes) and `npm test -- tests/heights.test.js`. `npm run data:heights -- 804,-165` only tells which buildings stand at that place, with the `x`, `z` and `kind` that the list asks for.

A height without a page does not belong there. If the map draws the tower and its lower part as one outline, the height counts for the tower on it.

## Where the ground is wrong

The ground is a grid with one height every 62.5 m, also seen by satellites. Where houses stand wall to wall they probably saw the roofs instead. Such points are put right in `KNOWN` in `shared/terrain.js`: `[x, z, metres above the sea]`, each one a point of the grid. The map files stay as they are, and the city, the
map and the ways of the guide all read the new height. The first eleven points are those around [Jalan Hang Lekir](../places/jalanhanglekir.md#the-ground), which is flat in photos and rose by 3.9 m here (31 December 2026).

There has to be a reason that one can see, such as a street that is flat in photos. Then let all tests run with the new ground alone, and look at everything that stands on it.

## What the game makes of it

`npm run data:heights` ([scripts/measure-heights.mjs](../../scripts/measure-heights.mjs)) does it with the finished map files, in about two minutes. It is a part of `npm run data:build`. The same files
always give the same heights.

1. **What stands in [fixed-heights.mjs](../../scripts/lib/fixed-heights.mjs) keeps its height:** 80 buildings with parts made by hand that end at their roof, stand on it or go over it. And what `shared/stations.js` mends
   or hides. Whoever makes a front for a building from now on makes it for the height that it has now. Then the building does not belong into that list.
2. **From measured to real.** `real()` in [measure.mjs](../../scripts/lib/measure.mjs) turns one into the other, with a table made from the 48,000 buildings whose height is known. Houses fit, towers are
   measured too high: 60 m are really 40 m, 90 m are 65 m. Over 98 m it is the usual height of such towers, 101 to 131 m.
3. **Whole floors.** A row of houses or shops gets the same number of floors, as most of its neighbours have. Blocks of flats of the same size on the same ground get the same height, and if the
   map has the height of one of them close by, that one.
   **Beside a tower everything looks higher than it is.** So a row of houses that rises towards a tower stays a row, a tower in a row of shops gives its height to none of them, and a narrow house between
   high ones gets at most one floor more than its lowest quarter shows.
4. **Towers on a wide lower part.** The map often draws a mall, a car park or shops with towers on them as one outline. Where the pictures show clearly that a part of it is much higher, that part
   becomes a building of its own: 908 towers on 460 buildings. What flats stand on is a car park then. Not every tower that looks high on one side only has a lower part: most of them lean. So the
   lower part has to be wide and flat, and the outline must not fit on what is high (`carries()`).
5. **Lower parts whose towers the map draws itself** are measured only 10 m away from these towers. Where nothing is left of them then, the guess stays.
6. **A tower in pieces** is one tower: small pieces get the height of the large one, and if the map knows one piece, the others that look as high get that height. And 72 outlines are in the map twice:
   both copies get the same height.
7. **What the map calls a roof** is often a whole tower, or one side of a hipped roof. If the pictures show it high, it becomes a building ([roofs.mjs](../../scripts/lib/roofs.mjs)).
8. **A house, car park or factory as high as a tower** becomes flats or offices. They have other windows.
9. **Nothing grows into the trains.** Below raised tracks, stations and their stairs a building stays as low as it was. Below roads and footbridges only low ones do: a tower may stand there, for the road or
   the bridge leads past it or into it. New towers never stand on tracks or roads.

268,677 buildings have another height than with the guess: 10,033 by more than 10 m, 6,065 by more than 20 m, 3,444 by more than 40 m. Two at Bukit Bintang are told by hand (`tall` in
`shared/stations.js`): the block at Pintu C and the small one before it, where the pictures show nearly empty ground.

## How good it is

Tried with the heights that are known: a quarter of them was hidden, then what the tool found was compared with them, four times, until each had been hidden once. In the middle column are the heights of
[pull request 83](https://github.com/umunero/klang-valley-3d/pull/83) in the same test.

| Of 49,401 buildings | the old guess | pull request 83 | now |
| --- | --- | --- | --- |
| how far off, on average | 6.5 m | 3.6 m | 2.7 m |
| more than 10 m wrong | 5,400 | 2,399 | 1,917 |
| more than 20 m wrong | 3,830 | 1,375 | 999 |
| more than 40 m wrong | 2,468 | 693 | 475 |
| lower than 15 m, but shown as a tower of more than 40 m | 474 | | 43 |
| higher than 60 m, but shown with less than 30 m | 415 | | 52 |

| Real height | how wrong the middle one was with the guess | how wrong it is now |
| --- | --- | --- |
| up to 5 m, houses with one floor | 3 m | 3 m, most of them still get two floors |
| 5 to 8 m, houses with two floors | 0 m, 69 of 100 were right | 0 m, 93 of 100 are right |
| 14 to 20 m, for example flats with five floors | 4 m | 3 m |
| 20 to 45 m | 12 to 20 m | 6 m |
| 45 to 60 m | 31 m | 9 m |
| 60 to 110 m | 32 to 43 m | 12 to 13 m |
| more than 110 m | 94 m | 40 m, because nothing over 100 m is measured |

In the real map it is better than in this table: there the known heights are not hidden, and most of the highest towers have one.

**Factories and malls are measured, too.** The other session left factories as they were, for they looked wrong by some metres. But of the 5,639 factories with a "known" height only 22 have metres. The others
have only a number of floors, and how high a floor in a factory is, is a guess itself. With these 22 the pictures are 4.3 m off on average, the guess 4.4 m. Of 88 malls the middle one is 5.5 m off, with the
guess it was 8 m.

## Two sessions, one way

The pull requests [83](https://github.com/umunero/klang-valley-3d/pull/83) and [87](https://github.com/umunero/klang-valley-3d/pull/87) had a tool of their own: `scripts/raise-buildings.mjs`, `scripts/heights/measure.py` and
`scripts/heights/heights.bin`. These three are gone, for two tools would change the same map files one after the other; they are still in the history (`a56d71a`). Their list of published heights stayed and got 13 more
towers, and their footbridges and exits stayed, too. **Who has a better height adds it to `towers.json`, nothing else.**

What is better now:

- The tool of the other session raised or lowered whole outlines. So shops with a tower on them became one thick block or stayed low.
- Roofs that are towers stood on thin posts, for example at Raja Uda, 136 m high.
- Menara TM was 12 m high, it has 310 m.
- Seven buildings had swallowed parts that were made by hand: three blocks of the school at Maluri, three shops at Bukit Bintang, one at Jalan Meru. Now none does.

## What is still wrong

- **Towers over 94 m** without a published height have only the usual height, 101 to 131 m. Some 200 towers with a name have not been looked up yet.
- **Towers that lean far** in the pictures can be much too low, for example one of the two round ones at KL Gateway beside the station Universiti: 16 m. Its twin is 157 m high. It needs a page with its height.
- **Lower parts between towers** are off by 10 m on average (67 of them have a known height), with the guess it was 13 m.
- **Houses with one floor** often get two: the pictures cannot tell 3.5 m from 6.6 m.
- **What was built after June 2023** has the height of what stood there before. Where the pictures show empty ground the guess stays, for that is right more often: of 20 such buildings with a known height and
  a guess of more than 20 m, 16 are really towers.
- **Houses that are missing** in OpenStreetMap are still missing. Google and Microsoft have outlines of them. The owner was told about this second step, and has not decided it.
- When the map is made anew, `build-tiles.mjs` still goes by the guess when it cuts away what stands in the way of raised tracks and flyovers.

## Doing it again

- `npm run data:fetch -- heights` downloads 400 MB and keeps 108 MB of them in `data/raw/heights/`. In the cloud it works with `NODE_USE_ENV_PROXY=1` before it.
- The satellites work only once on the same map files, because the tool puts new towers into them. `heights` in `public/data/ground.json` says that it was done; from then on the same command only puts in the
  published heights. To do all of it again take the files from before, `public/data/` of the commit `6530a88`, and put the marks of the known heights into them (they are only in the newer ones), or run
  `npm run data:build`.
- `tests/heights.test.js` looks at the table, at a small made-up place, at the published heights and at the map files: names with their heights, the fronts made by hand, tracks, far towers, rows of houses.
- `skyline.bin`, the towers that one sees from far away, belongs to the heights. The same tool writes it.
- The marks were put into the map files of 22 December 2026 once, by comparing them with OpenStreetMap. From the next `npm run data:build` on `build-tiles.mjs` puts them there.
