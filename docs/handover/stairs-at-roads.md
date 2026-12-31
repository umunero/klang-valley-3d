# Stairs and footpaths end at the edge of a raised road (30 December 2026)

"Repair the stairs", pull request [163](https://github.com/umunero/klang-valley-3d/pull/163), joined by the leader on 31 December 2026 in [166](https://github.com/umunero/klang-valley-3d/pull/166) with [two additions](#walls-below-the-stairs-and-paths-around-them), in `main` and online since that day, 10:30. On the map a footpath or stairs that lead on to a raised road for cars go on to the middle of that road, and come down from there. So at the edge of the road they were already up to 5 m too low. From the street one saw
stairs that end at the side of a road or below it, the avatar walked through the concrete, and at some places nobody got up. Now they are as high as the road at its edge, and come down from there. The map files are the same as before: it is
done when a tile is unpacked.

It builds on the rails of raised roads, [road-rails.md](road-rails.md), and is joined with `main` as it was with [162](https://github.com/umunero/klang-valley-3d/pull/162), the new Jalan Sultan, and [164](https://github.com/umunero/klang-valley-3d/pull/164), the picture that no longer stands still.
No way at Jalan Sultan changed, and with 164 it has only notes in common.

## What it brought

| Whole map | Before | Now |
| --- | ---: | ---: |
| Places where a footpath or stairs leave a raised road and are more than 30 cm too low at its edge | 266 | 13 |
| of them less than 3 km from the Petronas Towers | 66 | **0** |
| of them less than 500 m from a station | 128 | 6 |
| of all of them, more than 1 m too low | 79 | 6 |
| Walks along all raised footpaths and stairs, both ways, that do not arrive | 545 of 6,390 | 454 of 7,302 |
| Crossings on raised roads where asphalt hides a part of the stripes | 115 (916 m²) | 44 (146 m²) |

At 93 places where such a walk stopped one gets through now. No road for cars changed, and there is no new place where one falls more than 1.6 m. There are more walks because the ways have more parts: 811 new ones on the whole map.
To unpack a tile takes a bit longer, in the background: 0.9 ms instead of 0.7 on average, and 10 instead of 7 in the middle of the city, where most of these stairs are. To build the roads of such a tile takes about 140 ms, as before.

Near stations, those that were more than 1.5 m too low at the edge of the road. Now they are as high as the road, and one gets down and up again:

| Station | Metres from it | Too low before, in metres |
| --- | ---: | ---: |
| Pasar Seni | 53 and 499 | 2.6 and 2.3 |
| Phileo Damansara | 88 | 2.0 |
| Dang Wangi | 95 | 2.0 |
| Jambatan Kota | 182 to 195 | 1.9, 2.8 and 3.5 |
| Abdullah Hukum | 223 | 2.8 (here one gets only up) |
| Merdeka | 228 | 1.5 |
| Maharajalela | 256, 454 and 462 | 2.2, 3.9 and 4.6 |
| Asia Jaya | 272 | 4.4 |
| Taman Connaught | 273 | 1.8 |
| Taman Jaya | 314 | 1.9 |
| PWTC | 328 | 3.2 |
| Dato' Keramat | 343 | 1.9 |
| Bangsar | 467 | 1.6 |
| Masjid Jamek | 468 | 1.7 |
| Plaza Rakyat | 474 | 3.0 |

## How it works

Nearly all of it is in `reachRoads()` in `src/world/stairs.js`, what a landing needs besides stairs in `src/world/landings.js`, and how a way gets other heights and parts in `src/world/chains.js`. It is one of the last steps when a tile is unpacked, see `decode()` in `src/world/tile.js`:
after it only the stairs that stand in a street are moved out of it, see [stairs-in-streets.md](stairs-in-streets.md). So what is drawn, what one bumps into and the guide all know the same.

- **Over the road,** up to the outside of its rail, a footpath lies 3 cm below the asphalt, and a crossing 3 cm above it, so one sees its stripes. Both lean as the road does. On a road there are no steps. The marks are `sunk` and `lean`,
  and `src/world/roads.js` reads them: no kerb, no wall at the side, and the surface follows the slope of the road.
- **From the edge it comes down to where it was down before:** as a ramp if there is room (28 cm for each metre), else as stairs, 62, 70 or at most 80 cm for each metre. Nothing is steeper than `tests/ramps.test.js` allows.
- **Too little room?** Mostly a pavement passes there, on the ground beside the road. Then the place where they meet becomes a landing, and all ways come down from it as stairs, each along its own line. The map has 38 new landings now, 16 of
  them within 3 km. A landing that would be only a bit higher than 2.45 m lies at 2.38 m: up to there its sides go down to the ground, and there are no narrow gaps at its corners (`CLOSED`).
- **Between two raised roads** a way goes straight from edge to edge if there is no room to come down.
- **Where there is little room below another road or footbridge** a way takes away no headroom (`crossed()`).
- **It stays as it was** where a street, a house or a station is in the way.
- **At the border of a tile** a way keeps its height, because each tile is unpacked alone and both must come to the same one. A road that is cut off there still counts for a way that is cut off at the same border (`cut`): so both halves of the
  crossing at Dang Wangi lie on the road. What begins below the asphalt there comes out of it after a few steps (`OUT`).
- **The hidden edge** of a way on a road lies 35 cm below it (`SUNK` in `src/world/roads.js`). With 20 cm it came out as a white spike where the asphalt falls away beside a crossing.
- **Where two ways end at the same place, one on a landing and one on the ground below it,** they do not meet any more: `twos()` in `src/world/roads.js`.

## Walls below the stairs, and paths around them

Two things came to light when the leader joined it and looked at the pictures (31 December 2026). Both are mended in `src/world/landings.js`, which runs when all stairs of a tile are known.

- **Slits beside the road.** A road for cars stands on walls where it is lower than 3.1 m, stairs only up to 2.45 m. So where stairs come down from a road that is 2.5 to 3.1 m high, one looked through a slit at its edge into the hollow stairs: at Dang Wangi,
  Merdeka, Masjid Jamek, Pasar Seni, Semantan, Taman Jaya and Universiti. Now the stairs, and all ways on foot that meet them there, have walls as far up as the road (`closeSides()`, the mark is `solid`): 73 ways on the whole map. Where somebody gets through
  below one of them nothing is closed. With this the three landings that were open below are closed, too.
- **Landings in the way.** Where a landing stands now a pavement passed on the ground before. Who only wanted to walk past had to climb up to 2.9 m and down again, and the guide led people up there: on 5 of 32 ways past such a landing that were tried, now on none. A path on the ground goes now
  from the foot of one of the stairs around to the foot of the next one, if no house, water, street or other stairs are in the way (`goAround()`): 14 paths, the nearest one 135 m from Bandaraya, others at Merdeka, Pasar Seni, Asia Jaya, Maharajalela, Subang Jaya,
  Taman Jaya, PWTC, Dato' Keramat, Universiti, Masjid Jamek and in Putrajaya. **It lies 3 cm beside the stairs:** if it touched them, their rail would open there for half a metre.
- **For the guide every metre up or down is as long as 1.5 m more** (`CLIMB` in `src/world/ways.js`). Before, it led over a landing if that was a few steps shorter. Of 1,400 ways around all stations that were tried five are different now: two of them no longer lead
  6 m up and down again, at Abdullah Hukum and Seri Andalas.

## When you change something

- **No road for cars may change, and none may get another number.** The streets of the jams are known by their number. New parts of a way come at the end of `tile.roads`.
- **One start that does not work must not spoil the others.** `all()` tries every place, the highest ones first. If one fails it is taken out, everything from there on is taken back (`takeBack()`), and the others begin anew. So the result
  does not depend on what was tried before.
- **If you only want it to be faster,** compare what `decode()` makes of every tile before and after, all roads with all their points and marks: for the 2,835 tiles that takes four seconds, and nothing may differ. What took long on
  30 December 2026: to ask whole roads instead of their pieces nearby (`sorted()`), to make the points of ways that nobody asks for (`chain()`), and to begin with all places anew when one failed.
- `tests/ramps.test.js` unpacks the tiles without the heights of the land, the city with them. Both have to work, and they do not come to the same stairs.
- **Afterwards run `npm run data:footways`.** The list of ways at stations knows them by their places. This time three rows of Pasar Seni changed.
- In a test take a point of the map as the goal on the ground, not the foot of the stairs: that moves with every change.
- When you count edges that are too low: where a path only passes below a motorway its edge is 5 m higher, and nothing is wrong. Seven such places had been counted at first.
- The slope of a road comes from half a breadth of the way before and behind the place. From one piece of the road alone it is wrong: at Dang Wangi one is only 28 cm long.

## What is left

- **26 of the 604 places where such a way begins on a raised road stay as they were,** because something is in the way: a street, a house, a station, the border of a tile, or another road close above. At 13 edges it is still more than 30 cm
  too low, none of them within 4 km of the Petronas Towers.
  - KLIA T2, 121 m from the station: -2974.1, 45590.4 and -3027.4, 45625.9, both 2.4 m. The stairs lead from the middle of one road to the middle of another that is 5.5 m lower, and there are only 2.6 m between the two.
  - Jambatan Kota, 149 and 160 m: -29221.6, 12285.7 (0.7 m) and -29222.4, 12307.4 (1.3 m).
  - KL Sentral, 527 m: -3240.8, 2897.3 (3.5 m) and -3242.5, 2899 (3.3 m). Stairs go down between two roads that lie side by side, and up again.
  - Abdullah Hukum, 193 m: -4370.9, 4509.6 (0.3 m). Kentonmen, 295 m: -3708.7, -4389.5 (0.9 m).
  - Further from stations: -3603, 4247 (0.7); -3920.8, -3784.5 (0.5); -2575.7, 12086.5 (1.1); -2298.4, 24720.7 (0.7); -28249.4, -7250.8 (0.6).
- **At 12 more it is 15 to 30 cm too low,** five of them within 3 km. That is one step.
- **At 44 crossings asphalt still hides a part of the stripes,** ten of them within 3 km. Most lie on roads that are lower than 30 cm, which this does not touch: -1277.7, 530.7; -1868.5, 1593.8; and -2059.5, -1020, where the crossing is 70 cm deep
  in the road. At Dang Wangi, on the west side, it is a fifth of the crossing, and its other side stands up to 20 cm out of the asphalt: the road bends exactly at the border of the tile, and one tile does not know the slope in the next.
- **At Merdeka (-1312, 1849)** the landing reaches 80 cm into the road, and two flights of stairs lie side by side. **At Pasar Seni, over the river (-2001, 2167),** an old crossing leads up at the border of the tile. Both are so on the map.
- **Two landings have no path around them:** Pasar Seni (-1861.4, 1701.2), where other stairs are in the way, and Semantan (-4976.2, 699.4), where the motorway ends. There one climbs over the landing.
- **One slit beside a road is still open,** in Putrajaya at the border of a tile (-3725.4, 25000), 736 m from the station.
- **Small things that one sees only from close by:** where several rails meet at Asia Jaya (-7974, 6063) some corners stand out of a post, and at Maharajalela (-1759, 2342) 3 m of the old path are left on the ground below the new landing.
- **Beside stairs that are lower than 1.6 m there was no rail,** as everywhere beside a street. Since 31 December 2026 there is one: [low-rails.md](low-rails.md).
- **How these stairs really look is not known.** The map only has a line and says "stairs" or "footpath". Heights, landings and how steep they are follow from the height of the road and the room beside it. Nobody has compared them with
  photos.

## Checked

- `tests/stairs-at-roads.test.js`: every edge of a raised road in the 144 tiles around the centre, also across the borders of tiles; 16 places near stations, where one walks and runs down such stairs and up again, and the guide knows them;
  nothing sticks out of the asphalt; and made-up stairs, with a pavement beside the road, with enough room, between two roads, below another road, at the border of a tile, and where something is in the way. With the code of before all ten tests
  fail. `tests/road-rails.test.js` is stricter now: five places where one got only up are open both ways.
- `npm test`: 3,155 tests, all pass, joined with `main` as it was with 164 and with the walls and paths. `npm run build` works. `npm run check:stations`: 175 stations, nothing new.
- The whole map: every edge of a raised road; walks along all raised ways, both ways; who presses against the rails around all changed ways (one falls deeper than 1.6 m at 16 places, before at 17, all of them older); and how much of the
  stripes one sees.
- Pictures before and after, by day, at 23:00 and with `--level=lowest`: `node scripts/look-town.mjs scripts/views/stairs-at-roads-town.json`.
- The walls and paths of 31 December 2026: three more tests, which fail without them. No road for cars changed, and besides these places only nine footpaths and stairs: a bend that would be only a bit higher than 2.45 m lies at 2.38 m now, as landings do. Around the 41 places where they are, 71 of 510 walks along raised ways did not arrive before the stairs were repaired, now 10 of 1,034, all of them older,
  and nobody falls. Along the 14 paths one walks and runs both ways on the ground. In the middle of the city a tile takes 0.3 ms longer to unpack. Pictures of all 14 paths, and of those near stations also at 23:00 and on the level "lowest".
- **Not checked:** a real phone, and how smooth it is. There is no graphics chip in the cloud.
