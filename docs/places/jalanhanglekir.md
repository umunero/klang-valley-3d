# Jalan Hang Lekir: from the LRT station Pasar Seni (KJ14) to Petaling Street

The third street with real shapes, step 5 of [job 15](../NEXT.md#15-buildings-and-an-avatar-that-look-real), after [Jalan Panggong](jalanpanggong.md) and [Jalan Sultan](jalansultan.md). Looked up, measured, drawn and built on 31 December 2026.

## Where it stands (31 December 2026)

- **Built like plan 1,** after the yes of the owner ("Build plan 1", 31 December 2026). In `main` and online since 31 December 2026, 19:08 ([170](https://github.com/umunero/klang-valley-3d/pull/170)).
- The street: the north side of Jalan Hang Lekir, from the corner of Jalan Hang Kasturi to the corner of Jalan Tun H.S. Lee, 85 m. Seven houses, with an open space and a lane between house 5 and house 6. Across from houses 1 to 5 the foot of the tall tower with a restaurant.
  With it the pavements on both sides, the crossing at Jalan Hang Kasturi, posts, signs and lamps, the wall of a building behind the south lane, and the red corner house beyond Jalan Tun H.S. Lee that closes the view.
- Why this one: from the LRT station one walks through it to Petaling Street, as KL Walk Guide shows. It begins 170 m from Exit D, in a straight line. Central Market, the gates and the roof of Petaling Street, and Jalan Sultan, all close by, have real shapes already. And almost every house can be seen in photos.
- Not part of it: the rest of the street, from Jalan Tun H.S. Lee over Petaling Street to its east end. In the map that is a way for walkers only.
- Every shape and every picture on it is made by code. No photo, no model of others, no logo.

The drawing that the owner said yes to. Where the 3D city differs from it, see [Measured later than the drawing](#measured-later-than-the-drawing).

![Plan 1](../pictures/jalan-hang-lekir-plan-1.jpg)

## Where to find it in the code

| File | What it has |
| --- | --- |
| [src/stations/jalanhanglekir.js](../../src/stations/jalanhanglekir.js) | the place: it puts the houses and the street together. No station, so `codes` is empty in `shared/stations.js` |
| [jalanhanglekir/plan.js](../../src/stations/jalanhanglekir/plan.js) | the lines of the fronts, the grid of the tower, on which level the floors lie, and how far the bodies of the city stand back behind the fronts |
| `jalanhanglekir/pair.js`, `tall.js`, `wisma.js`, `gable.js` | houses 1 and 2; houses 3 and 4; house 5; houses 6 and 7 |
| `jalanhanglekir/tower.js`, `beyond.js` | the foot of the tower with the restaurant, and the building behind the south lane; the corner house beyond Jalan Tun H.S. Lee |
| `jalanhanglekir/street.js` | pavements, the step and the tile floor below the tower, the crossing, paint on the road, posts, signs, lamps and lights |
| `SITES`, entry `jalanhanglekir`, in [shared/stations.js](../../shared/stations.js) | what the map had wrong: heights, corners, the road, lamps, paved ground |
| `KNOWN` in [shared/terrain.js](../../shared/terrain.js) | the ground of the quarter, see [The ground](#the-ground) |
| [tests/jalanhanglekir.test.js](../../tests/jalanhanglekir.test.js), [tests/ground-known.test.js](../../tests/ground-known.test.js), [tests/shapes.js](../../tests/shapes.js) | what has to fit together; the ground; the helpers, also for the next street |

**What it costs.** Counted on 31 December 2026 on the level "medium" at 960 × 720, all passes of one picture together, from the places in [To compare in the 3D city](#to-compare-in-the-3d-city) and two more. "Weakest level" is "lowest". Before is
`main` of the same day (`409a644`).

| Place | Triangles before | Triangles now | Calls before | Calls now | Weakest level before | Weakest level now |
| --- | --- | --- | --- | --- | --- | --- |
| P1, the whole row from Jalan Hang Kasturi | 181,000 | 220,000 | 136 | 144 | 74,000 | 79,000 |
| L2, along the street | 171,000 | 212,000 | 128 | 135 | 68,000 | 73,000 |
| P2, before the restaurant | 209,000 | 247,000 | 152 | 159 | 70,000 | 75,000 |
| L1, at the houses 1 and 2 | 282,000 | 319,000 | 149 | 156 | 79,000 | 82,000 |
| from Jalan Tun H.S. Lee to the west, -1668, 1494 | 223,000 | 266,000 | 136 | 142 | 50,000 | 55,000 |
| from Exit D of the LRT station, -1893, 1573 | 187,000 | 209,000 | 135 | 139 | 85,000 | 89,000 |

The street itself has 11,000 triangles that one sees from far away and 11,000 more from close by. Weak devices get 5,100 and nothing more from close by. (A board counts as two triangles.) That is less than Jalan Sultan has.
The heaviest street so far is the one before Lot 10, with 325,000 and 87,000 ([weigh.mjs](../../scripts/weigh.mjs)). On the weakest level one picture here is a little over that: from Exit D it is 89,000 now, and it was 85,000 before. The longest piece of work while it is made takes 4.4 ms on the cloud
machine, as long as in the two streets before. How smooth it is was not measured: a cloud machine cannot do that.

## Sources

Photos of KL Walk Guide. They were only looked at: none of them is in the repository or in the 3D city. Names in plain letters, no logos.

| Short | Page | What it shows |
| --- | --- | --- |
| L1, L2, L3 | [From the LRT station to Lee Wah](https://www.klwalkguide.com/2021/10/kuala-lumpur-lrt-pasar-seni-to-lee-wah.html), October 2021 | L1: houses 1 and 2 from the crossing. L2: houses 3 to 7 along the street, the sharpest photo. L3: the corner of Jalan Tun H.S. Lee |
| P1, P2 | [From the LRT station to Hotel O Pollodium](https://www.klwalkguide.com/2025/11/lrt-pasar-seni-to-hotel-o-pollodium.html), November 2025 | P1: the whole row from the other side of Jalan Hang Kasturi, with the painted walls. P2: houses 5 to 7, and the restaurant, whose glass mirrors the street |
| T1, T2 | [From Pasar Seni to Jalan Petaling](https://www.klwalkguide.com/2015/04/pasar-seni-jalan-petaling-5.html) | T1: April 2015, the west walls before they were painted. T2: a "new photo" on this page, which was last walked in October 2025. **It has the newest boards of houses 1 to 3** |

So the looks are those of about 2025. In P1 the boards of houses 2 and 3 are still those of 2021, in T2 they are new.

## How it was measured

- **Six photos at once:** L1, L2, P1, P2, T1, T2, and as a seventh the picture in the glass of the restaurant in P2. Corners of houses in the map tell where each photo was taken; an edge that is in several photos gets one height. 297 points, 262 unknown numbers.
  Each point is off by 0.7 to 1.7 dots at the end. From two different beginnings it comes to the same result.
- **The scale was checked with things that had no part in it.** Air-con boxes are 0.48 to 0.56 m high (real ones 0.54), a man at house 2 is about 1.7 m tall, the boards of the shops are 1.20 to 1.24 m high (four feet), houses 1 to 3 are 6.1 to 6.2 m wide (twenty feet).
- The photos of 2015, 2021 and 2025 agree in the heights to about 5 cm. **Good to about 5 %.**
- Houses 1 to 5 come out about 1.5 m further south than in the map. How that is settled stands in [Measured later than the drawing](#measured-later-than-the-drawing).

## The houses

"Along" is counted from the west corner of house 1 at (-1754.9, 1486.4) towards the east, on the line of the fronts. "Map" is the height that the house had in our city before.

| | House | Along | Wide | Floors | High | Map | Middle in the map (x, z) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Lime green corner house | 0 | 6.2 m | 2 | gutter 6.2 m, ridge 9.4 m | 19.9 m | -1751.2, 1479.3 |
| 2 | Orange-red house, KK | 6.2 | 6.2 m | 2 | gutter 6.2 m, ridge 9.4 m | 12.1 m | -1745.4, 1477.4 |
| 3 | Cream and green house, Al Baik | 12.4 | 6.15 m | 5 | front 18.4 m, ridge about 22 m | 15 m | -1739.9, 1475.5 |
| 4 | House with brown fins, Teo Hang Sam | 18.55 | 6.35 m | 5 | 16.7 m | 15 m | -1734.0, 1473.5 |
| 5 | Pink house with balconies, Wisma 2000 | 24.9 | 11.1 m | 5 | 18.8 m, a roof slab on it 19.9 m | 15 m | -1724.5, 1470.5 |
| | open space with the lane | 36.0 | 12.4 m | | | | |
| 6 | Green house with a gable, Weng Hoa | 48.4 | low part 5.7 m, high part 12.7 m | 2 and 4 | low part 8.3 to 10.35 m, gable 17.3 m | 12.1 m | -1695.8, 1484.8 |
| 7 | Low orange house, its long side | 66.8 | 18.3 m | 2 | 8.2 to 8.6 m | 12.1 m | -1679.3, 1484.8 |

**The finding** is the same as in the two streets before: low and high houses stand side by side, and our city gave them other heights. House 1, the first one that one sees, was twice as high as it should be.

The fronts in the map (x, z): houses 1 to 5 from (-1754.4, 1486.3) to (-1718.7, 1486.5), borders at x = -1748.5, -1742.8, -1737.3 and -1731.1; houses 6 and 7 from (-1703.6, 1487.2) to (-1670.8, 1487.4), border at -1687.9, only 5 m deep. In the photos the border between
houses 6 and 7 is 1.2 m further west, house 6 begins 3 m further west, and the low part of house 6 is missing in the map as a part of its own. The road is 6.4 m wide, its middle runs from (-1754.5, 1493.2) to (-1669.0, 1494.3), one way to the east.

## The ground

**In reality this street is flat,** to about 0.3 m over its whole length: the feet of the houses and of the people in the photos show it. **In our city it rose by 3.9 m:** 39.5 m at house 1, 41.3 m at the end of house 5, 42.1 m at house 6, 43.4 m at Jalan Tun H.S. Lee. Built on that slope, doors
and boards would not fit. It was a hump under the whole quarter, probably not a real one: from above, satellites see the roofs where houses stand close together.

**How it is mended:** the ground is a grid with one height every 62.5 m. Eleven of these points, from x = -1750 to -1562.5 and from z = 1437.5 to 1562.5, have a better height in `KNOWN` in `shared/terrain.js`. The map files stay as they are. The new heights are chosen so that this street is flat and
that they lie smoothly between their neighbours. They are not measured one by one.

| Place | Before | Now |
| --- | --- | --- |
| House 1 | 39.5 m | 37.5 m |
| House 6 | 42.1 m | 37.7 m |
| The end of house 7, at Jalan Tun H.S. Lee | 43.4 m | 37.8 m |
| Jalan Hang Lekir at Petaling Street | 43.6 m | 39.0 m |
| Exit D of the LRT station, and the gate at Jalan Sultan | 35.1 m, 39.7 m | the same |

Petaling Street with its curved roof, its north gate and the temple stand on this ground, too. They follow it by themselves: pictures before and after were compared, and all tests passed.

## Each house in metres

Heights over the pavement at the corner of house 1. "At" is counted along the street, as in the table, unless another edge is named. These are the numbers of the drawing. What was found out after it stands in [Measured later than the drawing](#measured-later-than-the-drawing).

**1, lime green corner house.** Plaster in lime green (olive in 2021). A flat pilaster at each end, 0 to 0.6 and 5.8 to 6.2, with a capital 5.7 to 6.1. Gutter 6.1 to 6.3, sticks out 0.73. A roof of pale corrugated metal, on its ridge a raised roof for air from 1.5 to 5.1, up to 9.8. Three windows at 1.2 to 2.1, 2.75 to 3.7
and 4.3 to 5.25, 4.12 to 5.56 high: brown, two wings, white bars with rings before them. Three air-con boxes, 0.8 wide, at 1.9, 3.2 and 4.5, their feet at 3.65 to 3.7. Board 0.4 to 5.9, 2.33 to 3.56 high, sticks out 0.25: "Pemborong Kristal & Aksesori", "GIFT ZONE" in red, "RESOURCES", Chinese letters, a blue strip at its foot
"CRYSTAL · GEM · GLASS BEADS · PEARL · ACCESSORIES · BEADING DIY". Below it a brown panel down to 1.8 and glass between thin wooden posts (a brown folding shutter in 2021). A rain pipe at the left corner, a small plant on the wall over it. Black cables towards house 2.
**Its west wall** on Jalan Hang Kasturi, measured from the front: 12.1 long, eaves 6.5 to 6.7, top of the gable 9.45 at 5.8. Pilasters at both ends and at 5.8, ledges at 2.9 and 6.0, a triangle of mouldings in the gable, a round hole for air 0.95 wide with its middle at 7.3. Windows 2.4 to 3.4 and 8.2 to 9.0, 3.9 to 5.1 high. An arch 0.45 to 1.8, top 2.1:
the end of a covered walkway behind the front pillars of houses 1 and 2. In 2025 a painting covers this wall: pale green, light blue, orange, dark blue.

**2, orange-red house.** Gutter 6.05 to 6.26, sticks out 0.37. A grey metal roof up to the wall of house 3. Two windows at 6.7 to 8.5 and 9.85 to 11.55, 4.24 to 5.36 high, each with three panes of glass louvres. Three air-con boxes, 0.9 wide, at 6.7, 8.05 and 9.3, their feet on the board. Board 6.3 to 12.3, 2.26 to 3.48 high, sticks out 0.6:
red with white and dark green stripes, a big "KK" from 7.9 to 10.6, "KEDAI SERBANEKA", "SUPER MART". A white banner 6.8 to 11.3 under it, 1.67 to 2.2 high. Pillars 6.2 to 6.5 and 11.75 to 12.55, orange with white and green stripes. An upright sign at 6.4 that looks west, 0.25 to 1.4 before the wall, 4.0 to 5.35 high. A green rack with gas bottles 6.45 to 7.55, 1.7 high.
A small orange sign "ATM" at 11.9 to 12.45, 1.85 to 2.3 high. Open shop up to 1.9.

**3, cream and green house.** Cream up to the ledge at 11.1, green above it. In every upper floor one band of dark windows from 12.8 to 18.2, eight panes wide and two high: up to 7.09, 8.27 to 10.49, 11.68 to 13.95 and 15.18 to 17.40. Ledges 0.24 to 0.3 thick with their tops at 7.67, 11.11 and 14.59, a roof slab at 18.44; they stick out 0.26 and go on to 18.85.
A thin cream pipe at 18.35. One air-con box at 14.3, its foot at 7.6. Board 12.4 to 18.5, 4.28 to 5.47 high, sticks out 0.45: dark brown, "RESTORAN", "AL Baik Nasi Kandar" in orange, a round yellow sign in the middle. A red-brown strip of roof under it, 3.94 to 4.21. An open eating place from 12.9 to 17.0, up to 3.7, dark red inside; a cream pillar 17.0 to 18.2.
An upright sign at 18.7 that looks west, 0.5 to 1.75 before the wall, 5.97 to 8.45 high, green over yellow: "AL-BAIK DI BISTRO".
**Its west wall** stands free over houses 1 and 2. Its top, measured from the front: 18.1 at 0, 20.3 at 1.8, 21.9 at 3.7, about 22 at 7, 21.5 at 11, 19.9 at 17. There it steps down to 15.4, its end is at 20.4. A big painting: yellow below, light blue above, a blue figure at the back, a red one near the front.

**4, house with brown fins.** Seven upright fins of brown-beige concrete before three floors, one every 0.93, each 0.75 wide, from 18.4 to 24.8, from 6.08 to 15.58 high, with joints at 9.24 and 12.40. A pale wall over them up to 16.7. Below them a beam 5.45 to 6.08, a band of glass 19.3 to 24.1, 4.25 to 5.45 high, and a dark red-brown wall 2.5 to 4.2 with grey letters:
"TEO HANG SAM REALTY" from 18.7 to 24.4 and "SDN BERHAD" to 22.9. Dark open entrance below. A grey pillar 24.3 to 25.0.

**5, pink house with balconies.** Pale pink-grey over two dark floors. Three floors of deep balconies at 25.4 to 27.0, 29.3 to 31.0 and 33.1 to 34.7, from ledge to ledge: 7.44 to 10.06, 10.74 to 13.52 and 14.20 to 16.97. In each a dark opening at the left and a pale wall at the right. Rails of about eight thin blue-grey bars, curved outwards, 0.75 high, 0.25 over the ledge. Bands
between two thin ledges at 10.06 to 10.74, 13.52 to 14.20 and 16.97 to 17.66. Wall up to 18.77 with raised letters "WISMA 2000" from 27.4 to 33.1, 17.93 to 18.63 high. A dark slab on the roof 19.8 to 19.95, from 25 to 33, and aerials.
**The two lowest floors** stand on pillars, 0.5 wide, at 27.9, 32.0 and 35.5. The wall lies back behind them, about 0.7 m on the upper one. **Upper one,** grey: a beam 6.6 to 7.4, the pillars 0.4 deep, in the wall yellow louvred shutters up to 5.9 with dark blue round heads up to 6.6: two side by side at 25.25 to 27.9,
one at 30.8 to 32.0, one at 34.15 to 35.3. It is open to the lane at its east end. **The shop:** red board 24.1 to 35.6, 3.2 to 4.62 high, sticks out 0.8: "MALAYSIA NATIVE PRODUCTS & DRY FRUITS" and Chinese letters, all in yellow. Under it the pillars are clad in red, 0.55 deep, a fourth stands at 24.4. On their
side to the street two have golden Chinese letters, one below the other, the last one has small golden signs. Big red lanterns between them, boxes with goods behind. At the left, behind the pillars, a grey roller shutter with a dark red board over it from 2.5 on. Two signs that look west: "SiLC", white and red, at 25.1, 0.42 to 1.36 before the wall, 5.1 to 7.0 high; one with a green durian at 36.1, 0.6 to 2.1 before the wall, 5.0 to 7.1 high.

**6, green house.** Bright lime green. **Low part** 48.4 to 54.1: its roof of orange tiles falls to the lane, its edge rises from 8.34 to 10.35. **High part** 54.1 to 66.8: a plain band 13.09 to 14.41, over it the gable with its top 17.28 at 60.3, orange tiles behind it; the ridge goes only 4.9 back. Dark windows with bars: the lowest row over both parts, 48.65 to 66.0,
4.97 to 6.45 high; the next 54.75 to 66.05, 7.86 to 9.45; the highest in four pieces, 54.65 to 58.0, 58.45 to 61.75, 62.15 to 63.95 and 64.45 to 66.3, 11.04 to 12.68. Thin ledges at 6.47 and 9.53. Air-con boxes between the rows. A lilac board 47.7 to 66.5, 3.63 to 4.86 high: "WENG HOA" in dark purple. A lilac sign that looks west at its corner, about 1.0 wide, 0.4 to 1.4 before the wall, 6.6 to 8.05 high.
A dark red awning over the whole front, 3.5 at the wall, 2.3 at its edge, 2 to 2.6 out. **Its side to the lane:** windows 5.0 to 6.5 in the low part and 11.07 to 12.5 in the high part, more air-con boxes, a white band 3.16 to 3.57 and a small red-brown roof 2.7 to 3.0 under it. A dark shed of metal stands on the roofs behind the house.

**7, low orange house.** Only its long side stands on this street, its front looks to Jalan Tun H.S. Lee. The upper wall, 5.7 up to the top, is orange-red with upright ribs in 2025 (dark brown, and white with peeling paint, in 2021). Two round golden signs at its west end look west, 1.3 wide, 7.0 to 8.3 and 5.2 to 6.4 high. Under the orange wall something with white frames, 3.4 to 4.7, and an orange awning. In 2021 there was a
bakery with mint green pillars at the corner. Photos show this house only from far and along the wall.

## Across the street and on it

- **The foot of the tall tower** (middle -1737.4, 1511.3; 68.4 m high in our city): its beige upper floors stand out over the pavement, their underside at 8.0, with a slanting edge. Dark granite pillars 0.65 wide at about 3.4 and 16.5. **The restaurant** between them (2025, "YIPINLAO HOTPOT"): a low wall up to 0.85, glass between yellow posts, one every 1.95 (at 6.2, 8.2, 10.1, 12.1, 14.1
  and 16.0) with red brackets at their feet and heads, red beams 3.2 to 3.6, a small roof of black tiles from 5.2 at the wall to about 3.65 at its edge, a red rod over it, upright white slats 5.2 to 7.85. At 16.9 a round red post, 0.75 to 3.2, on a white foot and a granite block, 0.8 before the glass, with a little black roof: the way in begins there. In 2015 it was a bank, in 2021 a shop with a red front.
- **East of it,** after the south lane: a low building. In 2021 a beige wall with a brown wooden edge of the roof at 4.6, in 2025 a dark blue-grey wall with a white shutter.
- **Lamps:** round dark brown posts with a ball on top (9.9), 0.18 thick up to a ring at 3.7, thinner above. Two arms begin at 9.0 and go out over the road in a V, each about 2 m long with its flat lamp. One stands at 18.9 and one at about 51, about 3 m before the houses. At the crossing, about (-1774, 1507), a tall pale grey lamp with a bent arm.
- Grey posts at the crossing, about 1 m high (in 2015 black ones with white rings). A yellow line along the kerb. A blue sign "JALAN SEHALA" (one way), boards with the names of the streets, a signal at Jalan Tun H.S. Lee. Our map has zebra crossings at x = -1754.5 and x = -1669.
- **Beyond Jalan Tun H.S. Lee** one sees a white and red corner house with a cut corner (middle about -1638, 1483): four floors, in our city 8.2 m. And a tall pink one, "PUSAT TUISYEN KASTURI" (-1606.8, 1477.1).

## Measured later than the drawing

While it was built, more points of the photos were laid on the ground and on the fronts. Where this differs from the drawing, this is right. "At" is counted along the street, as above.

- **Where the houses 1 to 5 stand.** In the photos their fronts are 1.54 m further south than in the map. Ours stand 1 m further south and the road stays where the map has it: so the pavement between them is as wide as in the photos, 2.9 to 3 m with its kerb. The lane mouth is 12.4 m wide, from x = -1718.9 to -1706.5.
- **House 4, the fins.** The drawing shows them 0.75 m wide. That was wrong: the broad brown faces in the photos are the **sides** of thin, deep fins, not their fronts. There are seven, 0.15 m wide, one every 0.91 m, the first at 18.95. Their pale fronts stand 0.3 m before the house, and the almost black wall between them lies
  0.6 m behind those fronts. They go from 6.12 to 15.55 high, with open joints at 9.28 and 12.48. The wall over them ends at 16.8.
- **House 3, below.** The open eating place goes only from 12.9 to 15.9. Then comes a cream wall with a narrow dark doorway, 16.15 to 17.05, 1.9 high.
- **House 5.** The red pillar at 24.4 reaches the ground. What one sees of its west side over the roof of house 4 is plain and pale grey.
- **House 6.** At least 7.4 m deep in the photos; ours is 9.15 m, a guess. Its gable roof goes 4.75 m back, behind it stands the shed of metal, whose roof rises to the east. On its side to the lane, counted from the front: a window from 0.7 to 3.7 in the low part, two in the high part, from 0.4 to 4.8 and from 5.1 to 6.95. Below them a dark shop behind bars.
- **House 7.** Orange ribs from 5.7 to 7.8 high, over them a slanting strip up to 8.25 and a flat top. White frames below them, two yellow boards, a long orange awning. At the corner the bakery of 2021: mint green, open to the street, a counter with cakes, white tiles, a string with small pictures.
- **The tower across the street.** Its upper floors stand 0.45 to 1.25 m further out than in the map, up to z = 1500.25; three photos agree. Their underside lies at 8.2, the edge slants from there up to 9.56, and the first two bands of windows lie at 10.9 to 12.55 and 15 to 16.65, with round corners. It has only four pillars at the
  street, 0.7 m wide, at 3.2, 16.4, 23.0 and 33.75. Two strips that the map has inside it are taken away.
- **Its foot** at the restaurant: a low wall 0.7 high, 0.42 m before the glass, seven yellow posts, one every 1.95 m. On the glass a narrow green strip with "Welcome", "YIPINLAO HOTPOT" and Chinese letters. **The way in** lies between the pillars at 16.4 and 23.0: six pale steps, each 0.145 high and 0.31 deep, that lead into the building,
  between two blocks of granite with a palm in a pot on each. At Jalan Hang Kasturi: a lower wall with a dark slot for air, two bays of glass, then four steps up to a door.
- **The ground before it.** The pavement at the kerb is 2 m wide and dark, with rough strips where it was opened and closed again. A step of 0.19 m leads down to a floor of small tiles, 15.5 × 7.75 cm, 4.7 m wide, with a group of darker bands every 6.6 m, as far apart as the pillars of the tower. At the wall lie slabs of granite.
- **The crossing at Jalan Hang Kasturi** is one smooth pale slab, 4.7 m wide, without stripes, at x = -1753.5. At its ends stand four round grey posts, 1 m high. In the map it was a zebra crossing 1 m further west. The one at the south lane has no stripes in photos either.
  The city paints nothing below the slab (`smooth` in `shared/stations.js`). At first it did: one did not see it from the pavement, but from about 5 m up the old stripes came through.
- **On the road:** yellow lines at both kerbs. White dashes, 1.72 m long, one every 5.6 m; they do not lie in the middle, but nearer to the tower.
- **Three brown lamps with two arms,** at 18.9, 51 and 76, about 2.5 to 3.2 m before the houses, and a tall pale grey one at the corner of Jalan Hang Kasturi (-1756.9, 1497.25). The three of the city that no photo shows are gone (`unlit`).
- **The building behind the south lane** is 8 m high in the map. In 2021 a scaffold with a blue net stands on it, up to about 19 m, so ours is 19 m high. That is not certain. Below it is dark grey as at its corner in 2025, with a white shutter at the lane.
- **The corner house beyond Jalan Tun H.S. Lee,** red and white, was 8.2 m high in our city. Two photos agree on its floors to 0.3 m or better: its wall ends at 14.8, the edge of its roof at 15.9.
- **At Jalan Tun H.S. Lee** three square dark posts and a post with lights (-1666.35, 1482.9). Their places are read from L3 by eye.

## Not known, so it is a guess or left empty

- **House 7:** which shops it has. So there are closed shutters. The bakery at its corner is that of 2021; whether it is still there is not known. What stands on the two yellow boards cannot be read, so they are empty.
- Which shops are there today. The newest photo is about a year old.
- **What stands across the street east of the restaurant's steps:** that part of the tower's foot was seen only in 2021 and from far, so there is plain glass. Of the building behind the lane only the corner was seen: its front to the street is a plain wall.
- The red board over the steps: its letters cannot be read, so it has none. One post of the gate before the steps was seen; the second one is made like it.
- The windows of the tower to the street. They are made like those on its west side.
- How deep the shops are, and what they look like inside. The floor of house 6.
- House 5: whether its pillars hide more shutters than the photo shows.
- The roofs and the back sides of the houses 3 to 6. That the roof of house 3 is of metal is a guess.
- The two paintings. They are works of art of others and are not copied: only soft fields of colour, no figure.
- The shops of the corner house beyond Jalan Tun H.S. Lee. They stay as the city draws them. Only the first windows of its long side were seen; the others follow them.
- Which windows have light at night.

## To compare in the 3D city

From these places the photos were taken. Heights over the pavement at the corner of house 1, which lies at about y = 37.85 in our city.

| Photo | At (x, height, z) | Looking at | Opening of the lens, up and down |
| --- | --- | --- | --- |
| L1 | -1754.9, 1.4, 1506.2 | -1745.2, 0.8, 1483.2 | 58° |
| L2 | -1750.5, 1.1, 1500.0 | -1726.9, 2.5, 1491.8 | 54° |
| P1 | -1785.2, 2.1, 1511.9 | -1763.6, 1.9, 1499.4 | 51° |
| P2 | -1751.1, 1.3, 1502.3 | -1726.4, 4.9, 1502.0 | 54° |
| T1 | -1781.3, 1.9, 1513.3 | -1758.5, 0.6, 1503.3 | 49° |
| T2 | -1754.9, 1.1, 1505.8 | -1742.1, 1.8, 1484.4 | 63° |

## What is still different

- The upper floors of the tower, from 19.6 m on, have the wall of the city: beige with bands of windows, but not its round corners.
- The floor of tiles below the tower is about 0.4 m wider than in the photos, because the road and the pavement keep their real width.
- Our kerbs are 0.13 m high. Before the tower the real one is almost level with the road, so in a photo one sees the yellow line behind it, and in ours not from everywhere.
- Cars, scooters and people: the owner wants none here, to save work for the processor.
- The houses around it, also those in the lane, and the rest of the street beyond Jalan Tun H.S. Lee: they are those of the city, with made-up shops.

## What a next street can take from this one

- **The kit** has grown: see [its README](../../src/stations/kit/README.md). Roofs of metal, bars with rings, ground in any shape, steps in the pavement and soft fields of colour for painted walls are there.
- **Ground that satellites saw wrongly** is put right in `KNOWN` in `shared/terrain.js`, point by point, without writing the map files anew. Look at everything that stands on it, and let all tests run with the new ground alone before a house is built on it.
- **A photo along the street shows the sides of whatever stands out,** and they look like fronts. The fins of house 4 were drawn five times too wide because of it. Measure such a thing in two photos from different angles.
- **An entry of `tall` finds a house by the middle of its corners in the map.** House 5 was missed by 3 m, and its body stayed too low. The test of this street counts the houses now.
- **`painted` in `tests/shapes.js` knows the walls of the city,** too. It found a window that a wall of the city hid by half; by day one did not see it, only by night.
- **A body of the city can come out through the side of a house,** when only its corners at the street are moved (`corners` in `shared/stations.js`). Here a pale patch stood on the green side wall of house 6. Move the corner behind it as well. `covered` in `tests/shapes.js`
  finds that now. It also found it in the two older streets: a pale strip beside the dark blue house in Jalan Sultan, and a wall with windows over the bare brown side of house 4 in Jalan Panggong. All three are mended.
- **On the level "lowest" the first two pictures of a list are too dark in the shade.** How much sky a street sees is worked out in the background after arriving. The third picture is right.
