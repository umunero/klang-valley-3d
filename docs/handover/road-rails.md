# No gaps in the rails of raised roads where a footpath comes on to them (30 December 2026)

From a footpath or from stairs one can get on to a raised road for cars. At 21 places that were known one fell off it there, 2 to 6 m deep, once 11 m: its rail had a gap. Now nobody falls at any of them, and the ways on to these
roads are still open. The rules are the same for every raised road, so nearly all other gaps in the city are closed, too. The map files are the same as before: it is done when a tile is built.

It builds on the corners of footbridges, [corners.md](corners.md), and on the ends of raised ways, [ends.md](ends.md), and is joined with the newest `main` of 30 December 2026, that is with 154. Its pull request is [155](https://github.com/umunero/klang-valley-3d/pull/155).

Later on the same day two things came on top of it, and the rails stayed as they are: [ways are open where a rail stood across them, and no sky shows below the rails of junctions](#open-ways-and-no-sky-below-the-rails).

## What it brought

| | Before | Now |
| --- | ---: | ---: |
| Of the 21 places: the avatar comes from all sides and presses in 24 directions, walking and at full speed. He falls more than 1.6 m at | 21 | **0** |
| Whole map: places at raised roads where he falls so deep, outside of houses | 1,114 | **12** |
| of them less than 60 m from a raised footpath, so where people get to | 144 | **1** |
| Ways over the edge of a raised road, from a footpath or stairs on to it and back, that are open: of 1,889 | 1,655 | 1,674 |
| Ways from one raised road to the next that are open: of 35,282 | 35,171 | 35,170 |

For the whole map a program first asked at every 25 cm of all edges: is there a wall, does a floor go on, or is there a hole? Then the avatar's own walk went to all 2,544 places with a hole, before or now, and pressed in 12 directions
at full speed.

New ones are open, for example the stairs near Masjid Jamek at -1175, 1007: a rail stood across them. The other 215 are closed, nearly all of them as before: at most the map has a step of more than 45 cm between the footpath and the road.
Only two of these ways are closed that were open. At -7440, -785 the map lets a footpath run up inside of a ramp, and one fell through its side there. At 1245, -8762 one could turn back around the tip between two roads, through a slit of 27 cm.
Along the raised roads and the stairs themselves the rails closed more than that. Most of it is open again, see [below](#open-ways-and-no-sky-below-the-rails).
(The program also calls the footpath at -2078, 771 closed, but the avatar gets through there as before.)

The price, in 144 tiles within 6 km: 0.05 % fewer triangles near by, and the same further away. A tile takes 1 to 1.5 ms longer, of about 170 ms, in the background.

## How it works

All of it is in `src/world/roads.js`, if nothing else is said.

- **One rule for all edges:** `gate()`. A rail is open only where another floor goes on right at the edge, `floorAt()`. For roads it had been enough that a footpath was close, also where the two floors did not touch. If the footpath is
  more than a step higher, the rail reaches up to its floor. If it is more than a step lower, the rail is whole. The rim of a raised junction asks the same rule, in `bear()`.
- **Between two raised roads that part** there is a slit, too narrow for a rail at first. In it one sees the edge of the road, 3 cm lower than the asphalt, and now one also walks on that: `ledge()`. As soon as there is room, each road has a
  rail of its own.
- **Where only a footpath or stairs go on from the end of a road,** a rail stands across the rest of its breadth: the mark `part` in `src/world/ends.js` is for roads now, too, see `partly()` and `arm()` in `raise()`. `cap()` closes the end of
  the road below it.
- **Where a road goes on as a narrower one** it gets narrow slowly. If another road leaves no room for that, a rail leads from its edge to the edge of the wider one.
- **Where two raised roads lie side by side,** one lower than the other, the rail of the higher one had gaps of 5 to 8 m, and more on slopes. `blocked()` knows the height of the other road right beside the rail now.
- **Raised roads with a roof** (39 on the map) are known to the rails now. A rail stood right across them where a footpath or the next one came.
- **What one does not see:** the wall behind the rail of a road is 9 cm higher than the rail (`MORE`), or somebody on a road that is 40 cm higher steps over it. Where the rails of two roads end up to 60 cm from each other, a wall goes from
  one to the other: `knit()`. And inside of a junction a wall stands along a step of more than a metre.
- **The floor ends where the road ends that one sees.** A strip of floor (`lifts`) counts for 2 % of its length beyond both its ends, see `floor()` in `src/world/solids.js`. For a road of 60 m that is more than a metre of air. So bends,
  junctions and places where a road gets narrow have exact triangles instead (`tops`), and at an end with a rail beside stairs the strip ends with the road. Only in the opening the floor goes on for 15 cm, because the stairs may begin so
  much later.
- **The small face at the end of a rail** (`seam()`) looks to the side that belongs to the left or the right rail. Before, it took its direction from the next piece, and where a way turns on the spot that was chance: one looked into the rail.
  It is better at 395 places now, most of them on footbridges.

## Open ways, and no sky below the rails

"Ways and sky strips", 30 December 2026. In `main` and online since 19:09 that day ([160](https://github.com/umunero/klang-valley-3d/pull/160)). It was joined with `main` as it was with [158](https://github.com/umunero/klang-valley-3d/pull/158).

| Whole map | Before | Now |
| --- | ---: | ---: |
| Raised footpaths and stairs that something closed although there is room | 26 | **0** |
| Raised roads for cars, the same | 39 | **1** |
| Walks along all footpaths and stairs, both ways, that arrive: of 6,390 | 5,812 | 5,845 |
| Walks along all raised roads, both ways, that arrive: of 26,130 | 25,316 | 25,360 |
| Raised junctions with a strip of sky below their rail, for who looks up from the street: of 1,144 | 1,139 | **0** |
| Places where one falls | the same | the same |

The 26 and the 39 were found by comparing 155 with another version of the rails, which was made at the same time. Most of them were closed before 155, too: it had closed only 5 of these footpaths and 2 of these roads. No walk that arrives in `main` stops now.
At 14 of the 26 footpaths one gets past the place in both directions, at 12 only up on to the road, see [below](#what-is-left). Four of the 14 still stop at another place in one direction, so 10 are open from end to end both ways.
On about ten of the roads nobody got through, or only in one direction. On the others one got past what stood there, but who ran along the whole road stopped at it. The nearest footpath is 2.1 km from the Petronas Towers (-1261, 1689), the
nearest road 2.4 km (998, 2186). Of the junctions 112 are within 3 km. In the whole map the strips were 16 km long.

**What stood in the way,** all of it in `src/world/roads.js`:

- **Stairs that begin in the middle of a road.** So the map has them, and at the edge of the road they are lower already. The rail opened for stairs that are up to 1.2 m lower there. Now it does up to 1.3 m (`DROP`), but only where the stairs go on below the
  road, not where a path just touches its edge: `leads()`. Where they are up to 1.6 m lower the rail stays closed for those on the road, or they would fall on to the stairs. But its wall begins 42 cm above the road there (`KNEE`), so whoever comes up
  the stairs passes below it.
- **The wall behind a rail on a slope.** It was as high all along as at its upper end, and went as far down as at its lower end. Who walked on another way above or below bumped into it. Where such a way is close, `passed()`, it is made of short pieces now: `stop()`.
- **A rail in the middle of a road.** If the other road is 40 to 50 cm lower, a rail stood beside the higher one, also more than a metre inside of the lower one. There one steps down now: `blocked()`.

**The strip of sky:** the underside of a raised junction ended at the edge of its floor, but its rail stands 30 cm further out. From below one looked through between them. Now the underside goes on to the outside of the rail, in `bear()`. It begins 5 cm
further in than the edge and 2 mm lower than the old one, or a dotted line of light stays. Weak devices never had the strip: there rails have no depth.

The price: 10 % more walls to bump into, because on slopes they are short pieces now, 0.04 % more triangles, and 2 ms more for the roads of a tile (39 instead of 37), in the background.

## When you change something

- **A slit of a few centimetres is a hole.** The walk asks for the floor only at the middle of the body. `arm()` looks 8 cm further out than the end of the road: if a floor is there, the rail is open.
- **Give the walk both floors in a test,** `lifts` and `tops`, as the real city does. With `lifts` alone there are holes in bends and junctions.
- **A new kind of end:** the rail at the side of a road comes from `gate()`, that across its end from `arm()`. Both ask `floorAt()`, but only `arm()` lets people down on to another road that is up to 1.2 m lower.
- **Where a rail begins or ends the road gets a point more,** `split()`, and lies level from side to side there. Where the land leans, one corner of such a point can lie below the grass. There a footpath adds none as long as the road is
  lower than 15 cm: nobody is stopped by a rail there anyway. On flat land it keeps the point, or the low beginning of the rail would be gone.
- **Weak devices** draw no top on rails, but they do in the slit between two roads, because one walks on it (`slit`).
- What stands in [corners.md](corners.md#when-you-change-something) holds here, too: faces that are seen from one side only, bright dots, and the numbers of `open`.

## What is left

- **At 12 places of the whole map one can still fall off a raised road,** none of them within 4 km of the centre. At three the road is cut off at the edge of the map: -18366.9, 27999.8; -36179.5, -14999.1; -36942.5, -14999.2. At the others
  roads meet at different heights. Mostly there is a step of 40 cm to 1 m beside a lower rail, and who runs down it flies over that rail: 3504.4, 2075; 4523.3, -639; -516.1, 10366.3; -10165, 3943.3; -10601.6, -868.5; -10667.5, -264.1;
  -14816, 18010.7; -20880.9, 8017.3; and -10460.6, 11252, the only one with a raised footpath near. With 24 directions one more was found, 2842.4, -6587.2, and with another program one at -7574.4, 3229.1, 1.6 m deep. A first step: let the wall
  behind a rail reach higher as long as a higher floor lies beside it.
- **Stairs that begin in the middle of a road** still seem to end at its side when one looks from below, and the avatar goes through the concrete there. About 100 stairs and footpaths of the map are more than half a metre lower at the edge of the
  road, 17 of them within 3 km, and 13 of these are less than 500 m from a station: Pasar Seni (-1863, 1701, 53 m), Dang Wangi (-996, 165), Tun Razak Exchange (789, 1718), Merdeka (-1261, 1689), Maharajalela (-1310, 1851) and others.
  At 5 of the 17 the wall of the road stops one, and nobody gets up: at Pasar Seni and Dang Wangi, and at -1176, 1004.5; -2081, 2126; -2025, 2182. Pictures: `node scripts/look-town.mjs scripts/views/stairs-at-roads-town.json`. It would look right if they ended at the edge, but then they get steeper, or need more room at their foot.
- **12 stairs and footpaths are open only up on to the road,** most of them because they are 1.4 to 1.6 m lower at its edge: -1261, 1689; -2097.6, 2149.2; -3279.9, 3682.8; -4377.1, 4537.9; -2558.1, 12091.8; -16146.7, 8801.2; -4359.3, 18579.6;
  -10865.1, 16236.7; -1482.2, 22503.7; -21852.7, -6723.6; -28031.5, -7282.2; -30944.6, 8450.5. The guide does not know that, `src/world/ways.js` knows no rails. Who runs down one that is 1.2 to 1.3 m lower drops on to the stairs, up to 1.4 m.
- **Other walks along raised ways still stop,** at the same places as before: 545 of 6,390 on footpaths and stairs, 770 of 26,130 on roads. 384 of them stop at a house, 138 at the end of a way that goes on nowhere, about 530 where another raised way of the
  map is only half a metre to 3 m higher or lower, 30 at a column, 22 at a step. The other 209 were not looked at.
- **Raised roads that 155 closed, and that are still closed or nearly closed:** at -4776, -7939 a ramp leaves a motorway 0.7 to 1.3 m below its edge. Before 155 one got down on one side of the ramp and up on the other, and fell in between. Now a wall
  stands along that step. At 4863, 14316 one gets past only in one direction. Another program, which runs along all raised roads over their whole breadth, names three more that have become narrower with 155: -5401.5, 4765.5, 145 m from
  Universiti; -10404.7, 1418.3, 111 m from Bandar Utama; -21923, -6754. They were narrow before, too, and runs over 12, 30 and 60 m found no difference there.
  The footpath at 5194, 6622 is open only from the north-east since 155.
- **One raised road that the other version had open is still closed:** at -10194.7, -4367.1 there is only 1.74 m of room below another road. It was closed before 155, too.
- **At a bend where a raised road gets narrower** one can still look into the end of a rail from below. That was found with made-up roads, nobody has looked for it in the city.
- **Some roads of the map lead over others that are only 1.3 to 2.5 m lower.** A road is 1.1 m thick, so nobody gets through below: -4367, 4516; -4369, 4530; -4371, 4510; -3230, 2876; -3250, 2882; -3253, 2903. It was so before.
- **Grass at the foot of ramps:** where the land leans strongly to the side it still comes through the road at some of them. That is older. Within 8 km it is gone on 42 m² now, and new on 3 m². It would go at all of them if the corners of
  every point that `split()` adds lay on the straight lines between the points of the map.
- **Steps inside of junctions** are as before, see [junctions.md](junctions.md#what-is-left).

## Checked

- `tests/road-rails.test.js`: the 21 places (20 since the evening of 30 December: the junction near Taman Equine at -4059, 18243 lies on the ground now, see [tunnels.md](tunnels.md#roads-and-stairs-in-the-way-of-a-train)), walking and at full speed, and nine others; every way on to those roads and every way from road to road there; and made-up roads: a footpath beside a road and beside a junction, higher and lower and
  at all distances; two roads that part, level, up and down; a path and stairs at the end and at the side of a road, at many angles; a road with a roof, one that goes on as a narrower one, two side by side on a slope, and the foot of a ramp.
  Most of it also as weak devices see it, and with a look into the ends of the rails. With the code of before nine of the ten tests fail; the tenth asks whether the ways on to the roads are open.
- Joined with `main`: all 3,073 tests, the build, and `npm run check:stations`, 175 stations: nothing new. The walks over the whole map were done again after that.
- 21 views before and after (20 are left, for the same reason), by day, by night and as weak devices see them: `node scripts/look-town.mjs scripts/views/road-rails-town.json --out=check-results/road-rails.jpg`, with `--hour=23` or `--level=lowest`.
- The open ways and the strips of sky: four more tests in the same file, with 14 of these places, made-up stairs and roads, and looks from below. With the code of before each of the four fails. Joined with `main` as it was with 158: all 3,111 tests, the build, and
  `npm run check:stations`: nothing new. Walks along all raised ways of the map, falls at all rails, joints and borders of tiles, and 37,260 looks up below the rails of junctions: before and after. Pictures by day, by night and as weak devices see them:
  `node scripts/look-town.mjs scripts/views/open-ways-town.json`. In 61 views of older lists only the strips are gone, and at 312, 2972 the rail between two ramps begins a few metres later.
- **The session that made 155 tried the open ways, too,** with its own programs, because the owner asked for it: nobody falls at the 21 places, also not on the finished page, and on the whole map there is no new place where one falls. Over the whole breadth of all
  raised roads none is closed, 21 places are open again and 324 are wider. Three are a little narrower: -5449, -2604.7; -2907.5, 10468.2; -4224.6, 10448.8.
- **Not checked:** a real phone, and how smooth it is. There is no graphics chip in the cloud.
