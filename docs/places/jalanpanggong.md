# Jalan Panggong: the street in front of Entrance A of Pasar Seni (KG16)

The first street with real shapes, step 3 of [job 15](../NEXT.md#15-buildings-and-an-avatar-that-look-real). Looked up and measured on 28 December 2026.

## Where it stands (28 December 2026)

- **Built like plan 1,** after the yes of the owner ("Build plan 1", 28 December 2026). That yes was for building it. It goes to `main`, and with that online, only after another yes.
- The street: the ten houses on the east side, from the corner of Jalan Sultan to the lane that leads to Kwai Chai Hong, and the pavement in front of them. One sees them when one leaves the MRT station.
- Why this one: every house can be seen in photos, and each of them has its own outline in our map.
- Every shape and every picture on it is made by code. No photo, no model of others, no logo.

The drawing that the owner said yes to. Its houses 6 to 10 are 4 to 10 % too high, see [How it was measured](#how-it-was-measured); the 3D city has the newer numbers.

![Plan 1](../pictures/jalan-panggong-plan-1.jpg)

## Where to find it in the code

| File | What it has |
| --- | --- |
| [src/stations/panggong.js](../../src/stations/panggong.js) | the place: it puts the houses and the street together. No station, so `codes` is empty in `shared/stations.js` |
| [panggong/plan.js](../../src/stations/panggong/plan.js) | the lines of the fronts, and how far the bodies of the city stand back behind them |
| `panggong/corner.js`, `tall.js`, `low.js`, `sisters.js`, `gable.js` | house 1; houses 2, 4 and 5; houses 3 and 6; houses 7, 8 and 9; house 10 with its side to the lane |
| `panggong/lane.js` | the long old side wall of house 9 at the lane |
| `panggong/roof.js`, `street.js` | roofs of clay tiles; pavements, trees, benches, hedge, marks on the road |
| [src/stations/kit](../../src/stations/kit/README.md) | **the kit: shapes and things for every other street** |
| `SITES`, entry `panggong`, in [shared/stations.js](../../shared/stations.js) | what the map had wrong: heights, corners, how wide the road is, footpaths |
| [tests/panggong.test.js](../../tests/panggong.test.js) | what has to fit together |

**What it costs.** Measured on 28 December 2026 on the level "high" at 2560 × 1440, from the places in [To compare in the 3D city](#to-compare-in-the-3d-city). Before is `main` of the same evening.

| Place | Triangles before | Triangles now | Calls before | Calls now |
| --- | --- | --- | --- | --- |
| P1 | 226,000 | 290,000 | 190 | 195 |
| P3 | 224,000 | 302,000 | 176 | 179 |
| P4 | 128,000 | 183,000 | 133 | 136 |
| P6, in the lane | 278,000 | 327,000 | 190 | 196 |
| from the square, -1640, 1748 | 419,000 | 496,000 | 261 | 269 |

The street itself has 17,200 triangles that one sees from far away and 21,700 more from close by. Weak devices get 9,000 and 3,200. With its boards that is 9,950 for them, and a street may have 10,000 (`tests/stations.test.js`): whoever
adds something there has to take something away. How smooth it is was not measured: a cloud machine cannot do that.

## Sources

Photos of KL Walk Guide. They were only looked at: none of them is in the repository or in the 3D city. Names in plain letters, no logos.

| Short | Page | What it shows |
| --- | --- | --- |
| P1 | [From the MRT station to Kafei Dian](https://www.klwalkguide.com/2020/02/kuala-lumpur-from-mrt-pasar-seni_17.html) | houses 6 to 10 from the north, taken while the square was still a building site |
| P2, P3, P4, P6 | [From the LRT station to Kwai Chai Hong](https://www.klwalkguide.com/2021/10/kuala-lumpur-from-lrt-pasar-seni-to.html), 31 October 2021 | P2: house 1 from the square. P3: houses 2 to 10 from the corner. P4: house 9 and the lane. P6: into the lane, between the houses 9 and 10 |
| P5 | [From the MRT station to Kwai Chai Hong](https://www.klwalkguide.com/2020/01/how-to-get-t-kwai-chai-hong-from-mrt.html) | house 1 with its trees and benches (13 June 2019), and newer pictures of the corner and of the lane behind |

The newest photo of the houses 2 to 10 is from October 2021. **Shops may have changed since then.**

## How it was measured

- The corners of the houses in our map tell where each of the photos P1 to P4 was taken. With that, every point on a front has its height. All four were worked out together, so that ledges that are in two
  photos get one height.
- **Measured twice, and the second time counts.** For the drawing one ledge of house 10 had been read 15 to 25 dots too high in P4. That pulled the houses 6 to 10 up by 4 to 10 %. It was read again, and all four photos were worked out anew.
  The heights stay the same when the eyes of the photographer may be at any height (they come out at 1.5 to 1.7 m). **All numbers below are the new ones.**
- **Good to better than 1 metre.** The map itself may be wrong by some decimetres.
- **Checked:** the 3D city was laid beside the four photos from the same places. Windows, ledges, signs and roofs lie on each other.
- **The lane (P6)** was worked out from things that P4 shows as well: brackets, a pipe, a pair of shutters. Near the street it is good to 0.2 m, 20 m farther in to about 1 m.

## The houses

"Along" is counted from the corner of Jalan Sultan towards the south, on the line of the fronts. "Map" is the height that the house had in our city before.

| | House | Along | Wide | Floors | High | Map | Middle in the map (x, z) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | White tiles, corner of Jalan Sultan | 0 | 29.9 m | 5 | 20.5 m, top not seen | 16 m | -1598, 1720 (behind it -1592, 1721; -1586, 1721; -1577, 1722) |
| 2 | Pale grey brick, a floor of glass on top | 41.9 | 6.0 m | 6 | 27 m, top not seen | 12.1 m | -1586, 1751 |
| 3 | Low old house, white, purple signs | 47.9 | 6.0 m | 2 | 8.7 m | 12.1 m | -1586, 1757 |
| 4 | Narrow tower of concrete | 53.9 | 6.0 m | 5 | 22.4 m, top not seen | 12.1 m | -1586, 1763 |
| 5 | Concrete with balconies, yellow signs | 59.9 | 11.9 m | 5 | 20.3 m | 12.1 m | -1586, 1769 and -1586, 1775 |
| 6 | White, pairs of tall windows, art shop | 71.8 | 6.0 m | 2 | 8.3 m, a newer roof over it 9.2 to 11.4 m | 12.1 m | -1586, 1781 |
| 7 | Cream, yellow arches | 77.8 | 5.9 m | 2 | 8.9 m, ridge 11.5 m | 12.1 m | -1586, 1787 |
| 8 | Painted brick, red arches | 83.7 | 6.0 m | 2 | 8.65 m, ridge 11.3 m | 12.1 m | -1586, 1793 |
| 9 | White, grey shutters, chocolate shop | 89.7 | 6.2 m | 2 | 8.65 m, ridge 11.3 m | 12.1 m | -1585, 1799 |
| 10 | Cream with green ledges, a gable | 102.2 | 17.1 m | 3 | 13.6 m, gable 17.4 m, stair tower 18.4 m | 12.1 m | -1603, 1816 |

For the houses with a tile roof "high" is their eaves, the edge of the roof at the street.

**The finding:** in our city all houses of the row were equally high, 12.1 m. Really old houses of 9 m and new ones of 20 to 27 m stand side by side. The
heights measured by satellites are settled for a whole row, so such a mixed row gets one height, see [heights](../handover/heights.md).

The line of the fronts in the map: house 1 from (-1599.8, 1704.9) to (-1602.2, 1734.7); houses 2 to 9 from (-1602.8, 1746.6) to (-1606.1, 1800.1); house 10 from (-1606.4, 1806.9) to (-1606.9, 1824.0).

## Each house in metres

Heights over the pavement. "At" is counted from the left edge of the house, as one looks at it from the street.

**1, white tiles.** Ground floor: shop windows 0.9 to 3.6 on a low wall of yellow brick, dark flower boxes before it, a frame of dark steel with its beam at 5.5 and a sloping glass roof at 3.7 to 4.3. First
floor: white tiles, a band of dark louvred windows 7.25 to 9.3 in five bays (the first at 3.5, one every 4.18, each 3.7 wide), some white grilles, air-con boxes at 6.3. Floors 2 to 4: rows of tiled boxes that
stand out, their feet at 9.35, 13.0 and 16.7, each 1.75 high, with dark windows over them, pink piers between the bays, dark red ones at both ends. The left 3.1 m hang over the walkway of Jalan Sultan from 9.35 on.
From 24.4 to 28.9 a plain wall with two small windows on each floor.

**2, grey.** Shop up to 4.5 with a flat roof that sticks out, a white band with the name 4.9 to 6.7. First floor: two narrow windows with round heads and white frames, 6.75 to 9.0. White ledges in pairs at
9.6 / 10.2, 14.0 / 14.6, 18.3 / 18.9 and 22.6 / 23.2. Between them one big window with a white frame on each floor, 1.1 to 4.9 wide, 2.65 high, a grille above it. Pale brick at both edges, 0.95 wide, darker plaster
between. Wall up to 24.4, then the floor of glass. **North side** (one sees it from the square), counted from the street: brick to 1.1, a plain field to 3.2, lattice blocks from 3.7 to 8.4, two windows with white
frames from 8.7 to 11.0 and 11.4 to 13.8. Red lanterns along the shop.

**3, low and white.** Eaves at 8.9, clay tiles. A purple sign that stands out, 6.0 to 8.1, a second one at 4.5, a dark red awning at 3.1 to 3.95.

**4, narrow tower.** From 5.6 up the front stands out by 0.85. Openings 6.6 to 7.7 (dark red awning over it, plants), 10.2 to 11.5 (two air-con boxes), up to 15.2 (a board with a picture before it) and 17.6 to 20.2.
On top a band with holes and fins. Chinese letters down the right pier. The bare side wall over house 3 is brown.

**5, balconies.** From 7.5 up the front stands out by 1.65, in two bays of 5.95. Walls of the balconies 7.5 to 8.6, 10.7 to 12.1 and 14.3 to 15.8, above each a deep, dark opening. On top holes at 18.5 to 18.8 and fins
at 19.1 to 19.8. Two yellow signs hang over the street (11.6 to 14.4 and 7.8 to 10.4), a yellow one at 5.7 to 7.0, a tall red one at 3.1 to 7.1.

**6, art shop.** Three pairs of narrow windows with white frames, 4.85 to 6.8, at 0.46, 2.32 and 4.2, each pair 1.04 wide. Fields of brown brick above them, 6.92 to 7.57. A big white board 3.57 to 4.77. The eaves of the old tile roof at
8.34; over it a newer roof of grey metal sheets on a frame, from 9.2 at the street to 11.35.

**7, 8 and 9, three sisters.** Three windows each with round heads: 1.2 wide, 4.54 to 7.77, the arch 0.22 high, their middles at about 1.1, 2.9 and 4.8. Shutters: slats above, a solid panel in the lowest third. Small panes in
the arch, five across. One moulding runs from pillar to pillar: level at 6.89 between the windows, up beside each of them and over its arch. Ledge 4.1 to 4.43, beam from 3.78, ceiling of the walkway 4.07. Columns 0.95 wide, one for two houses, 0.57 deep; flat
pillars with capitals above them. Behind them an open covered walkway, 2.0 deep. Eaves at 8.65. House 7 is 0.27 higher in all of this. House 9: brown wooden doors, two windows with bars, holes like a clover leaf over them, black letters on the
beam, a round-headed way out to the lane, a sign on an iron bracket.

**10, gable.** The end of a row of seven houses along the lane. Shoulders at 13.6, top at 17.4, white edges. Second floor two groups of three windows, 9.35 to 11.02, each 1.42 wide, the groups at 4.0 and 10.42, one window every 1.72; green blocks below them,
8.22 to 8.66, green hoods above. First floor the same with round heads, 3.92 to 6.95. Green ledges 7.65 to 8.13, 7.08 to 7.33 and 3.24 to 3.56; a round green awning 2.36 to 3.25. A half-round window in the gable, 13.3 to 14.54, an oval one at the left
that stands ajar.

**The side of house 10 at the lane.** A low part 13.6 high with a tile roof and pairs of small windows; behind it, 2.74 to 7.8 from the front, the stair tower, 5.7 wide, with two green ledges and windows of glass blocks. From P6: two small windows 1.3 to 1.9 high at 2.9 to 5
from the front, a red-brown steel door and one of steel bars behind them, a long steel bracket at 3.15 with two air-con boxes at its far end, a thin level pipe, two white pipes where the tower ends, and a sign across the lane, "Kedai Runcit Sin Hing Loong". The mark of a drink
on that sign and the painting on the wall were left out: they belong to others.

**The side of house 9 at the lane** (P6). White paint for the first 2.1 to 2.6 m, then one long bare wall as old as the house, without a shop: pale green-grey paint that has come off, brown plaster, black stains. Dark pillars that stand out a little at 4.9, 12.3, 20.5 and
24.6 from the front, a level step in the wall at 4.3, a second gable from about 15.6 to 24.9, two rows of air-con boxes at 3.5 and 4.6 (14 to 19 from the front), a small red shrine at 18.6. Our city had painted a yellow house with made-up shops there.

**In front of house 1:** a grey path, white gravel, benches of pale stone and dark steel, young trees with stakes, low plants, a kerb with a yellow line. Together about 6 m, less towards the south.

## Measured later than the drawing

While it was built, more points of the photos were laid on the ground and on the fronts. Where this differs from the drawing, this is right.

- **House 5:** its two yellow signs hang **across** the street at the pier in the middle, 1.9 to 3.0 m out: "Culture Street Arts & Gallery" 12.3 to 14.4 high, "Wan Fo Yuan" 7.4 to 9.4. In the drawing they were
  flat. The board with a picture at house 4 stands across, too.
- **The ground:** in our city it comes from satellites and falls 2.2 m along the street. The photos show the real street almost level, with ledges that go on from house to house. So the floors of the houses 7 to 9 lie on one level, those of 6 and 10 half way
  between that and their own ground (`level` in `plan.js`).
- **The road** is 9.4 m wide from kerb to kerb at house 1 and about 11.2 m before the houses 2 to 9, with a row of parking bays. In the map it was 6.4 m and too near to house 1. `broad`, `roads` and `move` of `SITES` settle that.
  From z = 1741.9 to 1803.2 it is one straight line, so that no gap opens between its pieces. Our pavement ends 0.33 m from it, and there stands the kerb.
- **Marks on the road** (x, z): stop line from -1611.05, 1707.25 to -1615.55, 1706.85, 0.3 wide; the line in the middle begins there, unbroken to z = 1711.6, then dashes of 2.95 m, one every 5.15 m; an arrow to the left between
  z = 1713.4 and 1709; yellow lines 0.25 to 0.35 m from both kerbs; yellow marks like a T at the bays, one every 2.55 m.
- **Trees before house 1:** at 6.2, 9.4, 14.7, 17.7, 23, 26 and 31.8 m along it, 0.85 m from the kerb. On the photo of 2019 they are young trees with stakes, on that of 2021 dense bushes down to the ground. Built are the young
  ones, as in plan 1.
- **The hedge** across the road, at the square, 0.9 m high, loose and round: from -1616.75, 1707.6 to -1616.85, 1738.
- **House 6 has an awning** over its open shop, thin, pale and almost flat, 3.05 to 3.2 m high and 1.25 m deep. The drawing left it out.
- **The stripes of the crossing** lie between the kerbs only (`stripes` of `SITES`). They were yellow here, as in the photos of 2021. Newer photos show small grey stones with white stripes, so that is how it is built since 30 December 2026, see [jalansultan.md](jalansultan.md).
- **The bare brown side of house 4** over house 3 goes all the way back since 31 December 2026. Before, from 10 m behind the street on, a wall of the city with windows stood a few centimetres before it.

## Not known, so it is a guess or left empty

- The top of the houses 1, 2 and 4: the photos end below it. Built up to the height at which the photos end, with a flat roof.
- The windows of house 3: signs hide them. White shutters are a guess, as in the drawing.
- The side of house 1 to the lane, and its back: built like its front.
- The name over the shop of house 2, the Chinese letters on house 4, the words on the yellow board of house 5 and on the green awning of house 7: not readable. The boards are there, without words.
- The floor of the covered walkway, and what the ground floors of the houses 3 to 8 look like inside. That it ends at a wall at house 6 is a guess, and so is the wall at the south end of the walkway of house 10.
- The pots, troughs and boxes of the plants before the houses 5 and 6: cars hide them in the photos.
- The right end of the awning of house 10, and what stands on that of house 7.
- The side wall of house 9 more than 25 m from the street: one sees it only from the side. Two more pillars there are a guess.
- Which windows have light at night.
- **Which shops are there today.** The newest photo is from October 2021. A photo of today would settle that and most of this list.

## To compare in the 3D city

From these places the photos were taken. The same view in our city shows best what is still different.

| Photo | At (x, height, z) | Looking at | Opening of the lens, up and down |
| --- | --- | --- | --- |
| P1 | -1616.2, 1.7, 1755.4 | -1611.8, 5.4, 1780.0 | 51.5° |
| P2 | -1640.8, 1.6, 1699.2 | -1617.1, 3.0, 1707.2 | 40.5° |
| P3 | -1616.9, 1.6, 1703.7 | -1602.8, 1.0, 1724.4 | 41.7° |
| P4 | -1612.2, 1.5, 1792.9 | -1591.8, 12.4, 1807.4 | 42.6° |
| P6 | -1608.4, 1.4, 1803.4 | -1588.4, 3.2, 1804.4 | 40° |

## What is still different

- The row round the corner, on Jalan Sultan, has real shapes since 30 December 2026, too: [jalansultan.md](jalansultan.md). The pavement along house 1 on that street is laid by its file. In its photos house 1 was measured again: 3.54 m from floor to floor. Here it is built with 3.67. That is within what photos can tell, so it stays.
- Cars, scooters and people: the owner wants none here, to save work for the processor. There are cars only on the 22 roads of the jams.
- The other side of the street: the square, the car park and the houses south of it are still those of the city. In P1 one sees a big tree and Wisma Tun Sambanthan there.
- The five houses behind house 10, along the lane: P6 shows a green one with blue shutters and a yellow one at the far end. Their heights are not known; they keep those of the map and the made-up shops of the city.
- The lane itself: in P6 there are a gutter with grates along house 10 and cars on both sides.
- The covered walkway at Entrance A of the station (seen in P2) is not built.
