# Pavements end where the other road begins (29 December 2026)

Beside a street lies a pavement, beside a small street a kerb. Where another road comes, both have to stop, and behind it they have to go on. The city asked only at some places along a street whether another
road is there. So pavements stopped too early, or they lay across the other road, and at many corners two of them lay on each other. Now each one is cut exactly along the edge of the asphalt, as it is drawn.
The map files are the same as before: it is done when a tile is built.

The owner asked for it on 28 December 2026. While it was built, the pull requests [121](https://github.com/umunero/klang-valley-3d/pull/121) and
[122](https://github.com/umunero/klang-valley-3d/pull/122) mended a part of it. This work goes on from there: [junctions.md](junctions.md), [bends.md](bends.md).

## What it brought

Counted within 3 km of the centre, 64 tiles, in the finished shapes.

| | 28 December | With 121 and 122 | Now |
| --- | ---: | ---: | ---: |
| Beginnings of pavements at junctions, of about 6,660, where more than 0.5 m is missing though there is room | 1,703 | 324 | **1** |
| of them more than 5 m | 1,139 | 4 | 0 |
| all that is missing there | 20.0 km | 0.8 km | 0 |
| Pavements and kerbs that lie on another road | 1,965 m | 1,051 m | **5 m** |
| Pavements and kerbs that are missing somewhere beside a street though there is room | 85.5 km | 1.8 km | 0.06 km |
| Two of them on each other | 2.5 km | 6.0 km | 1 m |
| Edges where one looks through below a pavement | not counted | 9.4 km | 15 m |

The same in the whole map, 2,835 tiles:

| | With 121 and 122 | Now |
| --- | ---: | ---: |
| Beginnings of pavements at junctions, of 153,113, where more than 0.5 m is missing though there is room | 5,496 | **6** |
| Pavements and kerbs that lie on another road | 14.8 km | **0.12 km** |
| Pavements and kerbs that are missing somewhere beside a street though there is room | 54.9 km | 2.9 km |
| Two of them on each other | 150 km | 17 m |

The price: 12 of 100 more triangles for the streets of a tile, most of them for the sides of pavements that had none (4 of 100 on weak devices). A tile does not take longer to build than before: about 29 ms in the background,
24 for weak devices.

## How it works

- **One rule: a pavement lies where no asphalt lies.** `src/world/pavements.js` works that out, seen from above. It draws nothing. `Laid` knows all asphalt on the ground as shapes with three or four corners: roads,
  junctions, the round pieces of sharp bends, near a border also those of the neighbour. `asphalt()` and `crossing()` in `src/world/roads.js` give it the same corners that are drawn.
- **Each pavement is a strip** beside its street (`stripsOf()`), a little longer than the street (`reach()`), and it is made of pieces. `rest()` takes away from a piece what lies on it: first asphalt, then other pavements.
  Where two pavements would lie on each other the wider one stays, then the one beside the more important road: `before()`.
- **Only what has something in its way is cut.** All shapes are in a grid with cells of 20 m, so each piece asks only for what is near. That is why it costs no time.
- **Around the corner of a junction** lies a strip of its own, `corners()`. It begins on the very line where the one of the street ends, so the two meet without a gap. Where only one of two roads has a pavement, that one goes
  straight on to the other road (`toRoad()`), and a kerb goes around the corner.
- **Between two roads with less than 25 cm of room** (`NARROW`) there is no pavement. Asphalt closes the gap: `close()`. Weak devices do not draw kerbs, but they know where one would be. So they close such a gap, too.
- **Every end has a side.** Each edge of a part knows what it is (`EDGE`): the step up from a road, the back, a cut, or the start or end of a piece, where the next one may go on. `pave()` draws a side where nothing goes on.
- **Black and white is only the side to the road** (since 30 December 2026). Before, the back of a pavement was painted, too, as one saw at yards and lawns that lie lower. The material paints a kerb where its third number,
  how wide the pavement is, is more than 1 m; the back gets 1: `kerbstone()` and `lid()`.
- **Beside a ramp** the pavement ends where the road is 10 cm above the ground (`LEVEL`).
- **A parking lane with a roof is in a house** or below it. There the pavement goes on, as if there was no lane (`housed()`). All other roads with a roof cut it. Without this rule 17 m of pavement in front of Exit C of
  Bukit Bintang were gone, at -119, 1311.

## Where people cross (later on 29 December 2026)

At Bukit Bintang a wedge of pavement and pieces of kerb lay on the yellow crossing, between the two halves of Jalan Sultan Ismail.

- **The strip between the two halves of a street** has a thin kerb around it (`MIDDLE`, 45 cm) and no pavement. So has a short road that leads through it (`ISLAND`, at most 12 m), but only on the sides where the
  strip is: `widthsOf()` in `src/world/roads.js`. It is such a strip if it lies on the right of a one-way road at both ends of the short road. Else there may be houses between two streets.
- **A zebra crossing is a shape in `Laid`, too**, but only a kerb ends there, not a pavement: `stripes()`. The last 3 m at both ends do not count (`ENTRY`), there one steps up. The map often makes one crossing of two
  pieces that meet in the middle, and that is no end.
- **A loose bit of kerb beside a crossing** that is shorter than about 2 m is left out (`LITTER`).
- On the whole map 1,138 of 4,330 crossings had a kerb in the middle, now none. With pavements it was 1,656, now 898: what is left are pavements between two streets, there one steps up and down again. All numbers
  here are without the crossing at Bukit Bintang, which was measured, see below.
- **The stripes lie only on the street, up to its edge** (`cross()`), also where that leads slanted across the crossing. The map leads a crossing from the middle of one pavement to that of the other one, so the stripes
  began on the grass, 2 to 4 m before the kerb: 7.7 km of stripes within 3 km, now 50 m. There the footpath goes on now, and also between the two halves of a street. `Laid.street()` tells what is at a place. At a yellow
  crossing nothing goes on: there the file of the station lays the ground.
- **The stripes lie on top of a junction.** They are built 1.2 cm higher than the streets, just as its surface (`ATOP`). Before, that hid stripes at 279 of 1,403 crossings within 3 km, now at 5, and most of the second
  diagonal at Bukit Bintang. The dark spot below people lies 2 cm higher as well (`LIFT` in `src/life/darkspots.js`): it has to be 1 cm over the stripes, or the slope of a street cuts it. One sees that on weak devices by night.
- **Where two crossings lie on each other only one has stripes** (`earlier()`), or they flicker: seen from afar the graphics chip does not know which one is in front.
- **Two pieces of one crossing** that meet end to end both end on the line between them, and overlap there by 1 cm (`join()`). Else a dark wedge or a line of dots is seen between them, as in the middle of Bukit Bintang.
- All of it costs 1 of 100 more triangles for the streets in the middle of the city, 0.1 on the whole map, and about 4 ms more for each tile, in the background.
- `tests/crossings.test.js` guards all this.

**A crossing that was measured** is not made from the streets of the map: `crossing` of a site in `shared/stations.js`. The first is in front of McDonald's at Bukit Bintang, see
[bukitbintang.md](bukitbintang.md#121-the-crossing-measured-on-29-december-2026).

- `shared/crossing.js` holds it as numbers: the asphalt, what is a kerb higher, the rows of bars, the paint. `src/world/crossing.js` draws it, with the material of the streets (`SURFACE.made`): no new material and no new
  mesh. It costs 2,477 triangles in its tile, 2,057 on weak devices.
- Its asphalt and its islands are shapes in `Laid`, so they cut off the pavements of the map around it. The islands are also in the list of pavements, so one stands on them, and a way that leads over a low kerb has no step.
- The street itself is still there, below it. `roads`, `broad` and `move` of the site lead the streets and the ways on foot to where the real ones are, or the map comes out beside it.
- What is painted lies only 2 to 3 mm above what is below it (`layer` in `src/world/materials.js`). So all of it follows the ground closely, on weak devices, too (`CLOSE`), or the asphalt covers some bars there.

## When you change something

- What is drawn as asphalt on the ground has to be in `Laid`, too, with the same corners. Else a pavement lies on it, or ends beside it.
- No shape and no part may have a dent. The strip around a corner would get one at some junctions: there it keeps its own line (`dented()`) and is cut.
- Two tiles have to agree at their border. So `before()` decides by what stands on the map, never by the order of the list, and the strips of the neighbour are in the list as well (`own` is false).
- A pavement goes on for 2 cm over the edge of the asphalt (`UNDER`), or the ground would show between them.
- **What is drawn has to be told to the feet:** `pave()` and `slab()` put the top of each pavement and of each kerb stone into `pavements`, four corners each. `Solids.kerb()` lifts the traveller there. Without that his shoes are in the stone.
- `buildRoads()` uses its long lists again for the next tile, that saves time. What it gives away is a copy.
- `hypot()` in `src/world/mesh.js` is much quicker than `Math.hypot`.
- Rails beside highways and raised roads are another matter: `parts()`, `split()`, `fill()`.

## What is left

- **Where a small street has a sharp bend** or goes on as a road without a kerb, up to 1.2 m of its kerb can be missing, at 23 places within 3 km, for example at -615, 1393. That is most of the 2.9 km above. In some sharp bends
  nothing is missing at all: the road is drawn a little beside the line of the map there, and the count follows that line.
- **Weak devices** keep thin lines of grass between two small streets that lie close beside each other, as before. To close them, too, would cost 2 ms for each tile.
- **On a slope** a pavement can be up to 20 cm too high or too low where the ground has a fold: 0.2 of 100 m² are off by more than 5 cm. It was the same before.
- **18 ends have no side** within 3 km, together 15 m: there two roads meet that lie a little beside each other.
- **Beside a ramp** that is more than 1.6 m above the ground (`TOUCH`) a pavement goes on below it. Where the ramp gets lower it is cut. So it can end below the edge of the ramp, for example at -5629, 1055.
- **Some footpaths of the map** lie on a junction.
- **A pavement between two roads can lie across a zebra crossing,** like a traffic island: at 205 of the 1,461 crossings within 3 km, before it was 193. For example in front of Exit D of Merdeka, at -1022, 1760. Whether the real
  islands have an opening there nobody has looked up. Kerbs no longer do that, see "Where people cross". Counted as there, on the ground only, pavements do it at 202 of 1,403 crossings, before at 206.
- **At 5 crossings within 3 km a ramp or a raised road lies over the stripes**, for example at -1874, -1363. At the 46 crossings beside raised roads so it is with about 4 of 10 m. It was the same before.

## Checked

- `tests/pavements.test.js` guards it: made-up streets at eight angles, slip roads across a pavement, roads side by side, borders of tiles, ramps, folds of the ground, parking lanes, and 123 km of pavements in six tiles
  of the city, all of it also as weak devices see it. With the code before, seven of its eight tests fail.
- 19 pictures of 16 places before and after, each by day, by night and as weak devices see it: `node scripts/look-town.mjs scripts/views/pavements-town.json --out=check-results/pavements.jpg`.
- The station Bukit Bintang (MRT) inside and two trains at a platform by day and by night: the same as before. A practice trip from Hang Tuah to Imbi works to the end. In front of Bukit Bintang a picture has 2 of 100 more
  triangles than before.
- `npm run check:stations`: nothing new.
- **Joined with the shoes that stand on the ground** (132, on 29 December 2026): around 191 stations and landmarks the shoes are more than 5 cm in a road or a pavement on 91 m², before it was 116 m². In five parts of the
  city 39 of 348,000 tufts of grass and 38 of 27,000 trees stand on a pavement or a kerb, just as many as before. The streets are drawn exactly as on the branch of 129 (15 tiles, also as weak devices see them), and a tile takes as
  long as before. A whole picture in front of Lot 10 has 2 of 100 more triangles on the level "medium" and 1 of 100 more on "lowest", with as many drawing calls (`node scripts/weigh.mjs medium lowest`).
- **Not checked:** a real phone, and how smooth it is. There is no graphics chip in the cloud.
