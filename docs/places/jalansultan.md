# Jalan Sultan: the row across from Entrance A of Pasar Seni (KG16)

The second street with real shapes, step 5 of [job 15](../NEXT.md#15-buildings-and-an-avatar-that-look-real), after [Jalan Panggong](jalanpanggong.md). Looked up, measured, drawn and built on 30 December 2026.

## Where it stands (30 December 2026)

- **Built like plan 1,** after the yes of the owner ("Build plan 1", 30 December 2026). That yes was for building it. It goes to `main`, and with that online, only after another yes: [pull request 162](https://github.com/umunero/klang-valley-3d/pull/162). In `main` are the drawing and the first version of these notes ([159](https://github.com/umunero/klang-valley-3d/pull/159)).
- The street: the north side of Jalan Sultan, from the corner of Jalan Tun H.S. Lee to the gate of Petaling Street, about 155 m. Eight houses, the gate, and the low front in a gap between them. With it the curved roof over Petaling Street, the covered walkway at
  Entrance A, the pavements, the crossings of small stones, lamps, lights and signs.
- Why this one: it is the first thing one sees when one comes out of Entrance A, it goes on from Jalan Panggong, and almost every house can be seen in photos.
- Not part of it: Entrance A itself. In reality that is a long low building with a slanting glass wall and blue frames. In our city it is a small glass stair, and a made-up shop stands where the building is.
- Every shape and every picture on it is made by code. No photo, no model of others, no logo.

The drawing that the owner said yes to. Where the 3D city differs from it, see [Measured later than the drawing](#measured-later-than-the-drawing).

![Plan 1](../pictures/jalan-sultan-plan-1.jpg)

## Where to find it in the code

| File | What it has |
| --- | --- |
| [src/stations/jalansultan.js](../../src/stations/jalansultan.js) | the place: it puts the houses and the street together. No station, so `codes` is empty in `shared/stations.js` |
| [jalansultan/plan.js](../../src/stations/jalansultan/plan.js) | the lines of the fronts, on which level their floors lie, and how far the bodies of the city stand back behind them |
| `jalansultan/corner.js`, `tower.js`, `pair.js` | house 1; house 2; houses 3 and 4 |
| `jalansultan/gap.js`, `hotel.js`, `row.js`, `yellow.js` | house 5 and the fence; houses 6 and 7 and what one sees behind them; house 8 with the bakery; house 10 |
| `jalansultan/street.js`, `walkway.js` | pavements, crossings, kerbs, posts, signs, lamps and lights; the covered walkway at Entrance A |
| [pasarseni/gate.js](../../src/stations/pasarseni/gate.js) | the gate at Jalan Sultan and the curved roof. They belong to the station Pasar Seni, not to this place |
| `SITES`, entry `jalansultan`, in [shared/stations.js](../../shared/stations.js) | what the map had wrong: heights, corners, how wide the road is, lamps, paved ground |
| [tests/jalansultan.test.js](../../tests/jalansultan.test.js), [tests/shapes.js](../../tests/shapes.js) | what has to fit together; the helpers for it, also for the next street |

**What it costs.** Counted on 30 December 2026 on the level "medium" at 960 × 720, all passes of one picture together, from the places in [To compare in the 3D city](#to-compare-in-the-3d-city) and two more. "Weakest level" is "lowest". Before is
`main` of the same evening.

| Place | Triangles before | Triangles now | Calls before | Calls now | Weakest level before | Weakest level now |
| --- | --- | --- | --- | --- | --- | --- |
| S4, out of Entrance A | 273,000 | 318,000 | 187 | 197 | 72,000 | 79,000 |
| S8, along the row | 249,000 | 293,000 | 183 | 184 | 64,000 | 71,000 |
| S9, the gate | 244,000 | 275,000 | 162 | 173 | 75,000 | 77,000 |
| at the crossing, -1616.5, 1702.8 | 260,000 | 308,000 | 178 | 185 | 77,000 | 83,000 |
| in Petaling Street, -1534, 1640 | 168,000 | 204,000 | 125 | 135 | 64,000 | 67,000 |

The street itself has 20,300 triangles that one sees from far away and 7,400 more from close by, and the new gate with the curved roof 5,400 more than the old one. Weak devices get 8,500 and nothing more from close by, and 180 more at the gate. (A board counts as two triangles.) The heaviest street so far is the
one before Lot 10, with 325,000 and 87,000 ([weigh.mjs](../../scripts/weigh.mjs)). Here one picture reaches that: at the top of the stair of Entrance A it is 87,000 on the weakest level now, before it was 83,000. How smooth it is was not measured: a cloud machine cannot do that.

## Sources

Photos of KL Walk Guide. They were only looked at: none of them is in the repository or in the 3D city. Names in plain letters, no logos.

| Short | Page | What it shows |
| --- | --- | --- |
| S1, S2, S3 | [From the MRT station to Sri Maha Mariamman Temple](https://www.klwalkguide.com/2019/08/from-pasar-seni-mrt-station-to-sri.html), August 2019 | S1: the row out of Entrance A. S2: house 1 along the street. S3: its cut corner |
| S4, S5 | [From the MRT station to Kwai Chai Hong](https://www.klwalkguide.com/2020/01/how-to-get-t-kwai-chai-hong-from-mrt.html), new photos on an old page | **The newest looks.** S4: out of Entrance A, with the covered walkway. S5: from the crossing |
| S6, S7 | [From the MRT station to REXKL](https://www.klwalkguide.com/2025/06/mrt-pasar-seni-to-rexkl.html), June 2025 | S6: out of Entrance A. S7: up to the tops of both hotel towers |
| S8, S9 | [From Bukit Bintang to Petaling Street](https://www.klwalkguide.com/2018/05/bukit-bintang-mrt-petaling-street-10.html) | S8: older, the ground floors of houses 3 and 4. S9: newer, the gate, the bakery and the yellow corner house |
| S10 | [From the MRT station to Four Points](https://www.klwalkguide.com/2020/01/from-pasar-seni-mrt-to-four-points-by.html) | both hotel towers, sharp up to their roofs |
| S11 | [From the MRT station to Petaling Street](https://www.klwalkguide.com/2023/09/mrt-pasar-seni-station-to-petaling.html) | older: the gap and the low row from the crossing |
| S12 | [The LRT station Pasar Seni](https://www.klwalkguide.com/2018/09/kuala-lumpur-pasar-seni-lrt-station.html) | the whole west side of house 2 |
| S13 | [From the LRT station to Guan Di Temple](https://www.klwalkguide.com/2020/02/kuala-lumpur-from-lrt-pasar-seni_11.html) | the cut corner of house 1, and a piece of house 2 from near |
| P1, P3 | [Jalan Panggong](jalanpanggong.md#sources) | the same places, for the camera |

S4 and S5 have no date. They look like the photos of June 2025, and the bus in S4 wears the "20 years" of Rapid KL. So: about 2025.

## How it was measured

- **Eight photos at once:** S1, S4, S6, S7, S8, S10, P1 and P3. Corners of houses in the map tell where each photo was taken; an edge that is in several photos gets one height. Each dot is off by about 1 dot at the end.
- **The scale was checked twice.** With all widths of the map an air-con box is 0.79 × 0.54 m, as real ones are. And the posts of the covered walkway, which had no part in it, stand 3.03 m apart in S4 and 2.99 m in S6.
- **Good to about 5 %**, house 1 to about 7 %. House 2 about 47 m, 3 m more or less.
- **The gate and house 10 come from S9 alone.** Good to about 1 metre, no better: the place of that camera follows from the corner of house 10 and from people under the gate.
- **Checked:** the 3D city was laid beside the photos from the same places, by day and by night, on a strong level and on the weakest one.
- House 1 of Jalan Panggong is in these photos, too. Measured again it has floors of 3.54 m; it is built with 3.67. That is within what the photos can tell, so it stays.

## The houses

"Along" is counted from the cut corner of house 1 at (-1666.1, 1679.4) towards the east, on the line of the fronts. "Map" is the height that the house had in our city before. "Middle" is the mean of its corners in the map, as `SITES` wants it.

| | House | Along | Wide | Floors | High | Map | Middle in the map (x, z) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Pink corner house | -3.3 to 24.2 | 24.2 m, and a cut corner of 4.6 m | 2 | 10.3 m, a steel roof over it 12.4 m | 6 m | -1657.5, 1677.2 |
| | lane | 24.2 | 5.4 m | | | | |
| 2 | Brown tower with cream ledges | 29.6 | 23.2 m | about 12 | about 47 m | 40.7 m | -1623.3, 1662.3 |
| 3 | Old white house | 52.8 | 4.6 m | 2 | 8.0 m | 19.9 m | -1609.2, 1669.2 |
| 4 | White and yellow double house | 57.4 | 13.0 m | 2 | 8.1 m, balls on the posts 9.0 m | 19.9 m | -1603.6, 1669.3 and -1597.7, 1669.1 |
| | gap | 70.4 | 14 m | | | | |
| 5 | Low food front | 84 | 15 m | 1 | 5.6 to 6.9 m | missing | |
| 6 | Pale blue tower, behind 7 | 93 | west end 5.85 m | 8 | 26.2 m | 9 m | -1558.5, 1681.1 |
| 7 | Dark hotel tower, D Loft Hotel | 93 | west end 6.2 m, 32.7 m long | 7 and an open one on top | 24.8 m, its roof 28.8 m | 9 m | -1557.9, 1687.3 |
| 8 | Low pink row, a bakery at its end | 99 | 37 m, in the map 31.1 m | 2 | 7.7 m | 6 m | -1552.8, 1692.1 |
| 9 | Gate of Petaling Street | middle 141.5 | pillars 7.1 m apart | | about 8.6 m | ours was 8.9 m, pillars 14 m apart | made in `src/stations/pasarseni/gate.js` |
| 10 | Yellow corner house | 147.4 | 7 m | 2 | eaves about 7 m, roof about 8.5 m | 8.2 m | -1517.0, 1692.0 |

Behind the gap one sees a white house with a bare brown side: about 25.5 m, in the map 31.6 m, middle -1560.8, 1669.5. The house between it and house 6 (-1558.3, 1675.2; 23.8 m in the map) must be lower than about 10 m, or there is none:
one sees the bare side over it. Built with 7.65 m, a guess.

**The finding** is the same as at Jalan Panggong: houses of 8 m and towers of 26 to 47 m stand side by side, and our city had given a whole block one height.

The line of the fronts in the map (x, z): house 1 from (-1666.1, 1679.4) to (-1642.1, 1682.8), its cut corner from (-1669.3, 1676.1); house 2 from (-1636.8, 1683.7) to (-1613.7, 1685.9); houses 3 and 4 on to (-1596.2, 1687.6); house 7
from (-1573.9, 1692.0) to (-1541.3, 1689.3); house 8 from (-1568.1, 1693.1) to (-1537.1, 1695.0), really on to about (-1531, 1695.5); house 10 from (-1519.8, 1697.6) to (-1513.0, 1696.8). The front of house 5 is not in the map: from (-1581.1, 1683) to (-1580.4, 1691.9).

## Each house in metres

Heights over the pavement in front of the house. "At" is counted from the left edge of the house, as one looks at it from the street.

**1, pink corner house** (looks of 2019). Peach-pink plaster with stains, olive-grey pillars. Ground floor: a covered walkway behind pillars 0.69 wide, their capitals at 3.3, beam 3.3 to 4.0 with a ledge on it. Pillars and flat pilasters (0.56 wide, up to 9.1) at 6.2,
11.6, 16.8 and 22.4, one more at the corner. Windows 1.1 wide, 5.2 to 6.5, with brown frames, at 1.9, 4.2, 8.6, 14.2 and 19.25; a concrete hood at 6.7 over each. Parapet 9.5 to 9.75, from 3 m on 10.25. Air-con boxes at 4.6 to 4.9, black cables along the ledge, small plants in the wall,
white pipes at 0.5 and 16.3. A roof on dark red steel posts over the house, its edge at 12.4; a green gable behind it. Shops: a 7-Eleven up to the second pillar, a camera repair shop with yellow banners between 11.6 and 16.8, a shop with shelves.
**Cut corner:** two windows with holes for air over them, the board of the 7-Eleven 3.3 to 4.4, a dark red board "Birdnest cafe & guesthouse" 7.7 to 9.3, a parapet with a round top and a wreath up to 10.4, steel railings 10.0, two steps to the shop. The walkway is open to Jalan Tun H.S. Lee.

**2, brown tower.** Its **west side** has five bays. In each a field of red-brown brick and a window of two panes; a thin turquoise line runs across at the sill. Between the bays pairs of thin pale uprights. Cream ledges, deeper at the uprights, at 13.4, 17.0, 20.1, 23.5, 26.7, 29.7, 33.0, 36.3
and 39.7; a grey half floor, a ledge at 41.7, one more row of windows, a band with five Chinese letters 44.1 to 45.9, a balustrade up to 47.4. Below 13.4 pale pink plaster with small windows. Plain pale pink strips at the corners. The ledges are beams on the line of the houses, the brick lies 0.9 m behind them.
**Of its front to Jalan Sultan one sees only the last two metres** at its right end, in S4 and S8: the same beams, the same band, a tall pier down to the ground.
It is probably the old Mandarin Pacific Hotel: that one stood at [2-8 Jalan Sultan](https://www.kayak.com/Kuala-Lumpur-Hotels-Mandarin-Pacific-Hotel.339382.ksp), a travel site gives it [12 floors](https://traveloka.com/en-my/hotel/malaysia/mandarin-pacific-hotel-kuala-lumpur-45894500000), and the five letters fit. Not certain.

**3, old white house.** White with grey mouldings. Two windows with round heads, 0.8 to 1.8 and 2.45 to 3.4, sill 4.5, top 6.5. Eaves with a grey gutter at 7.5, a tin roof over them. A round pink-red sign at the upper left, a brown board 3.8 to 4.4: the tea shop CHAGEE
([10 Jalan Sultan](https://chagee.com.my/?p=17448)). The white arch on its ground floor stands in the wall to house 4, across the walkway. In 2019 the house was purple.

**4, white and yellow double house.** Counted from the left edge of house 3. White walls, grey mouldings in arches. Six windows with round heads, 0.9 wide (1.3 with the frame), left edges at 5.0, 6.7, 8.45, 11.25, 13.1 and 15.05; sill 4.5, bar 5.6, top 6.2, moulding 6.55. Bright yellow posts at 4.6, 10.5 and
17.0, their capitals at 6.7 to 6.9, balls on the first and the last one up to 9.0. A yellow ledge 7.8 to 8.1. Five open brackets of black steel under it, 7.0 to 8.0, at about 5.5, 8.65, 11.4, 14.3 and 16.8. An orange-brown flower box with green plants before the windows, up to 10.42 (S4); in S6 a pink garland with lanterns hangs there. A yellow board
3.85 to 4.5, of which only "COLOR H" can be read, a round purple sign beside it. Ground floor yellow, floor 0.2 over the pavement. In 2019 the house was pale yellow.
**The ground floors of both** are not what the drawing has. It took the arches for openings to the street. S8 shows one covered walkway below both houses, about 2.2 deep; the round arches are in the walls that stand across it. One pier at the street, 0.5 wide and 0.87 deep, at 10.34; behind it closed brown grilles, a thin strip in the
colours of the rainbow and a white sign; a picture in the last arch, at the east end.

**Behind houses 3 and 4** the old part of the house begins 3 m back: a row of dark openings 9.2 to 9.6, eaves 9.8 to 10.2, a grey-pink tile roof.

**The gap.** From the west: a pale low block, a fence of brown planks, a dark green hoarding with graffiti (about 2 m), plants, a white plastic barrier, a wooden pole. The kerb is black and white.

**5, low food front.** Its front looks west, to the crossing, about 7 m before the ends of the towers and about 9 m wide. S5: a black board "MALATANG" in yellow letters 5.5 to 6.85 with a round laughing face over it, a second board with a burger, a croissant and "D LOFT HOTEL" 4.1 to 5.4, a white awning with
a scalloped edge at 4.0, a dark green one under it, a small board with dishes. In S6 the board is green. **This front changes often.** Towards the street: the same awning goes round the corner, an orange round sign, small flags.

**6, pale blue tower,** its end to the west. Almost white in the newest photo. A floor every 3.37 m; white bands 9.64 to 10.27, 13.0 to 13.65, 16.4 to 17.0, 19.75 to 20.4 and 23.1 to 23.75. From its left edge: a white pipe at 0.2, a window of two panes 2.4 to 3.5 (1.2 high), two air-con boxes under it, two over
each other at 3.6 to 4.0, a strip of ventilation blocks 4.0 to 5.5 (2.6 high). A teal shutter on the top floor, a thin slanting roof, an old block of bare concrete on it up to 27.9. The band below the roof has the colour of the wall.

**7, dark hotel tower.** Charcoal grey. **End to the west,** from its left edge: a window 0.85 to 1.65, three air-con boxes over each other 2.0 to 2.7, a window 3.0 to 3.8 (each with one box under it), a thin white pipe, louvres 4.1 to 6.05 with about 14 slats. A floor every 3.33 m; louvres 6.9 to 9.65, 10.2 to 13.0, 13.55 to 16.3,
16.9 to 19.6 and 20.2 to 23.0. The open floor on the roof begins at 24.2 to 24.8 with four air-con boxes on its edge; a red tank up to 26.6 and a silver one up to 25.9 stand in it. A steel roof at 28.6 to 29.0 sticks out and comes down on the south side.
**Long side to the south,** over house 8: plain in its western half, then five columns of small windows with dark hoods, 15 m from the corner and one every 3.7 m, hoods at 9.0, 12.5, 16.0, 19.5 and 23.1. The hotel gives its address as [109 Jalan Petaling](https://www.expedia.com.my/Kuala-Lumpur-Hotels-D-Loft-Hotel.h88137508.Hotel-Information).

**8, low pink row.** Pink plaster, cornice 7.2 to 7.7, a ledge at 3.8, a clay tile roof behind the cornice. Small windows 1.0 × 1.4, sills 4.7, one about every 4.2 m. A blue-green awning at 2.5 to 3 over open shops. A black part at the west end, 7.4 high, with a water tank up to 8.5. Blue billboards on a steel
frame along the roof, about 2.5 to 3 m high. One more billboard on a tall frame far behind. **At the gate** "Something Bakery": white above, grey-green below, an arched window with bars, white box letters. In S9 it goes on almost to the gate; the map ends the row 6 m before.

**9, gate.** Red pillars with golden letters, about 7 m apart, a roof of **golden yellow tiles** about 10 m wide, ridge about 8.4, eaves about 7. A blue board with golden letters, "JALAN PETALING", 街廠茨, "PETALING STREET", about 4.8 to 6.4. A white band "SELAMAT DATANG · WELCOME" under it. A big red lantern at each end.
It stands between the bakery and house 10 and fills the opening, at about z = 1693, 3 m further south than ours had stood. Behind it the high curved roof over the street, white with coloured panels, about 11.4 m wide, 11.4 m high at its edges and 13.7 m in the middle, on slanting
white columns. **Until this job ours was wrong:** green tiles, white letters, pillars 14 m apart. In Street View of July 2022 gate and roof were green. S9 has no date, but looks newer, so it counts here.

**10, yellow corner house.** Ochre yellow with stains, a grey tile roof with wide eaves. Windows with round heads and pale mouldings, blue panes in the lower half. It goes on to the east.

**The white house behind** (11): two dark red ledges that curl up at the corner, 13.66 to 14.2 and 17.3 to 17.85.

## In the street

- **The covered walkway on the station side** (S4 and S6). It runs along the kerb, parallel to the street, from the way out of Entrance A towards the crossing at Jalan Panggong. Ten posts are seen, **one every 3.0 m,** from about (-1644.3, 1701.8) to about (-1617.2, 1705.5). Along the street this is good to about 3 m only.
  Dark grey steel posts, 0.2 to 0.28 wide, at the edge towards the entrance; the flat roof reaches from them to the kerb, its underside 2.3 over the floor of the entrance, from the seventh post on 0.3 lower. That floor is about three steps higher than the pavement under the roof. From the third post on a pale steel
  fence, 0.8 high, stands between them.
- Beside it: the tall sign of the MRT, 3.0 high, at about (-1638.6, 1707.8), and a board with a map, 1.8 high, from (-1643.3, 1707.9) to (-1641.4, 1707.7).
- Yellow bays "TEKSI" along the kerb, a kerb in yellow and black, beige blind paving, black double posts about 1 m high.
- Lamps with two arms on dark brown poles. Hedges in long boxes. A signal and warning signs at Jalan Tun H.S. Lee.
- **The crossings** at Jalan Tun H.S. Lee and at Jalan Panggong are of small grey stone blocks. The one at Jalan Panggong has white stripes in the newest photos; ours had the yellow ones of 2021 until this job.
- In front of house 1 of Jalan Panggong stand two kiosks: one red and white, and "Ding Dong Burger Station" with a green roof. On its side to Jalan Sultan: a sign "Sand Hotel", pink and turquoise shutters, a blue sign of a dentist.

## Measured later than the drawing

While it was built, more points of the photos were laid on the ground and on the fronts. Where this differs from the drawing, this is right.

- **The road** has three lanes of together 8.8 m, and bays for taxis on the side of the station. In the map it was 10.2 m wide and up to 2 m too near to the houses. `broad`, `roads` and `move` of `SITES` settle that.
- **The pavements on the side of the houses:** before house 1 2.84 m wide at the corner and 2.65 at its other end; from the lane on 2.5 m, growing to 4.6 at the end of house 4; before house 8 2.2 m at its west end and 3.2 at the gate. The kerb stands
  0.33 m farther out. The walkways of the houses 1, 3 and 4 lie a step of 0.16 higher.
- **The pavement on the other side, at the corner house of Jalan Panggong:** S5 shows one even pavement from the kerb to the walkway of the house. Our city had a pavement at the kerb and a way at the house, with a ditch
  of 0.5 to 2.3 m between them, right on the way from the station to the gate. Now our own lies there, from the crossing to the end of the house. How it is farther east was not seen; there the city's pavement reaches the houses.
- **Kerbs in black and white,** 0.6 m each: along the gap, along the first shops of house 8, and at the corner of Jalan Panggong. A worn yellow line at the kerb before house 1.
- **The crossings** are about 3.2 m wide. A stripe is five rows of small stones, about 0.65 m. Stripes are almost white at Jalan Panggong and almost worn away at Jalan Tun H.S. Lee.
- **Two yellow boxes** on the road where nobody may stop. Before the gate: its north-west corner at (-1529.3, 1700.6), lines 0.35 to 0.45 wide. The other one lies on the crossing with Jalan Tun H.S. Lee.
- **Black square posts,** 1 m high: seven round the corner of house 1, seven at the corner of Jalan Panggong. At the same corner a tall grey board with a red head and a map (-1597.9, 1703.3).
- **Four dark brown lamps with two arms:** before house 1 (12.8 m along it), before house 4, at the corner of Jalan Panggong, and 25 m to the east of it. The four of the city that no photo shows are gone (`unlit`).
- **Lights** for cars and walkers at the corner of house 1 (-1666.7, 1681.1 and -1670.8, 1676.6). They change with the clock of the city.
- **The covered walkway** is the covered footpath that OpenStreetMap has there. In reality it begins 12 m farther to the west, inside the entrance building. Ours begins where our glass stair ends, so it has five posts, every 3.0 m, and leads to the crossing.
- **Petaling Street** is paved over its whole width at the gate (S9). In our map it was a way of 5 m with bare ground beside it. It is paved now from house to house, from gate to gate (`paved`). The columns of the curved roof stand at its sides, so that
  one walks through the middle.

## Not known, so it is a guess or left empty

- **The front of house 2 to Jalan Sultan,** but for its last two metres. It is built like its west side. What the back of its open walkway looks like is a guess.
- Whether house 1 is still pink, and whether these shops are still there: its photos are of 2019. S13 (2020) shows the cut corner almost white, but the colours of that photo are changed. Its walkway ends at the lane in no photo; ours has a wall there.
- The full name on the yellow board of house 4, and the shops at the back of the walkway of the houses 3 and 4.
- What stands in the gap today, and on the boards of house 5. What its stalls look like inside. The ground before it: the step of concrete there is a guess.
- The ridge of the roof behind houses 3 and 4: one sees only its eaves.
- The windows of house 8 behind the billboards and trees. Its shops one by one: they have plain words such as "Kedai Beg". What is on the billboards: soft shapes without words.
- The gate: only the first four letters on each pillar can be read, so ours has no more. Its side to Petaling Street. Its two coats of arms are plain shields.
- The curved roof was seen only at its south end. How it goes on, and the stones of Petaling Street farther in, are a guess. The north gate was not seen: it is the old green one.
- The map on the tall grey board is only a pattern.
- How the covered walkway ends at the crossing, and how wide its roof is.
- Which windows have light at night.

## To compare in the 3D city

From these places the photos were taken. Heights over the pavement in front of houses 3 and 4, which lies at about y = 39.0 in our city.

| Photo | At (x, height, z) | Looking at | Opening of the lens, up and down |
| --- | --- | --- | --- |
| S1 | -1655.1, 2.3, 1705.8 | -1630.5, 0.8, 1701.5 | 48° |
| S2 | -1636.0, 2.4, 1702.8 | -1651.3, -4.8, 1684.4 | 61° |
| S3 | -1668.9, 1.5, 1696.7 | -1671.1, 2.2, 1671.8 | 63° |
| S4 | -1651.7, 2.5, 1705.5 | -1626.7, 4.0, 1705.3 | 69° |
| S6 | -1651.9, 1.9, 1705.3 | -1627.2, 4.4, 1702.1 | 73° |
| S7 | -1640.5, 1.3, 1704.3 | -1618.4, 12.9, 1706.2 | 68° |
| S8 | -1652.8, 2.4, 1705.1 | -1628.0, 5.0, 1703.6 | 49° |
| S9 | about -1529.2, 1.6, 1709 | about -1523.1, 4.1, 1685.8 | about 53° |
| S10 | -1648.1, 2.3, 1704.9 | -1623.3, -0.5, 1706.0 | 62° |

## What is still different

- **Entrance A.** The real one is a long low building with blue frames, 5 to 6 m farther south than our glass stair, with bays for taxis before it. Ours has paved ground there. The building would have to be measured and drawn first.
- **Stalls of the market** stand at the gate and beside the yellow house in the photos, and two kiosks before house 1 of Jalan Panggong. They are not in the drawing, so they are not built.
- The other sign boards and shutters on the side of house 1 of Jalan Panggong to Jalan Sultan.
- Cars, scooters and people: the owner wants none here, to save work for the processor.
- The shop houses in Petaling Street behind the gate, and the houses on the other side of Jalan Sultan: they are those of the city, with made-up shops.
- The corners of our kerbs are not round like the real ones, so posts and lights there were moved by up to a metre.

## What a next street can take from this one

- **The kit** has grown: see [its README](../../src/stations/kit/README.md). Ground, crossings of stone, roofs, windows with round heads, water tanks and billboards are there.
- **`tests/shapes.js`** finds what pictures miss: two surfaces in one plane, a wall that one sees from behind, a board or window behind a wall, a pillar through a sign. In this street it found 16 pairs of surfaces in one plane, side walls of shops that
  faced the wrong way, and two walkways with an open end. The windows without glass on weak devices were seen in a picture first; now the test finds them, too.
- A street may have 10,000 triangles on weak devices. Towers need few, old low houses with their mouldings most.
