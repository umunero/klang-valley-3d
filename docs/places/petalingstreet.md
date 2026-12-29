# Petaling Street: the houses south of the gate

The second street of step 3 of [job 15](../NEXT.md#15-buildings-and-an-avatar-that-look-real). Looked up and measured on 28 and 29 December 2026.

## Where it stands (29 December 2026)

- **Measured and drawn. Nothing is built.** The owner chose this street on 28 December 2026: measure the houses, draw a plan, no 3D before their yes.
- The street: the 39 houses of Jalan Petaling south of the gate, from Jalan Sultan to Jalan Balai Polis. W1 to W20 stand on the west side, E1 to E19 on the east side, both counted from the gate.
- **The plan has four parts, one file for each.** One place may have 10,000 triangles on weak devices (`tests/stations.test.js`), and Jalan Panggong needs 9,950 for ten houses.
- Names in plain letters, no logos. No photo of others is in this repository: the drawings are made by code, from the numbers below.

| Part | Houses | z in the map |
| --- | --- | --- |
| 1, next to the gate: one sees it first | W1 to W5, E1 to E6 | 1709 to 1746 |
| 2, around My City Hotel | W6 to W11, E7 to E12 | 1746 to 1783 |
| 3, the old cream row and YU Hotel | W12 to W17, E13 to E16 | 1779 to 1819 |
| 4, the end at Jalan Balai Polis | W18 to W20, E17 to E19 | 1814 to 1838 |

![Plan 1, the whole street](../pictures/petaling-street-plan-1.jpg)

![Plan 1, part 1 in detail](../pictures/petaling-street-plan-1-part-1.jpg)

![Plan 1, parts 2 to 4](../pictures/petaling-street-plan-1-parts-2-to-4.jpg)

## Sources

Street pictures on [Mapillary](https://www.mapillary.com/app/?lat=3.1419&lng=101.6979&z=19), licence CC BY-SA 4.0. They were looked at one by one. 88 pictures were used:

| Who, when | How many | What they show |
| --- | --- | --- |
| zh9567, 4 June 2026 | 30 | a drive from the south to the gate: both sides, colours and signs of today. **The newest** |
| filipb, 17 August 2025 | 22 | a walk, the sharpest pictures of the fronts |
| zh9567, 30 January 2025 | 8 | Jalan Sultan: the long sides of the two corner houses W1 and E1 |
| YikQin, 29 December 2024 | 2 | the view out of the gate |
| ahlang2, 17 July 2021 | 26 | all-round pictures with few cars: windows, feet of the houses, parking bays |

**Nothing was measured from Google Street View:** Google's rules forbid it.

## How it was measured

- **The 30 pictures of June 2026 were worked out together.** 23,859 points are seen in more than one of them; the middle one lies 0.4 dots off. The east fronts were measured in the pictures of 2021, laid flat.
- **Heights count from the pavement before the house**, on the east side from the floor before the shops. The west pavement lies 0.35 m lower than that floor; every west height below has this in it.
- **How good it is:** old houses about 0.2 m, tall blocks about 0.5 m, the two sides on Jalan Sultan about 1 m along the wall and 0.3 m in height.
- **Checked:** with six pictures of August 2025 that were not used before (middle error 4 to 9 cm, the worst 25 cm); the pictures of 2021 against those of 2026 (0 to 0.2 m, tall blocks 0.5 m); the
  drawing laid beside the pictures, window by window.

## The lines of the fronts

Both rows are straight lines:

- **West:** x = -1529.35 + 0.1 · (z - 1720)
- **East:** x = -1515.1 + 0.0966 · (z - 1723.4)
- **From wall to wall 14.0 m.** In our map it is 15.1 to 15.3 m. The west fronts really stand 0.1 to 2 m nearer to the street.

"Off the line" in the table says how far a front stands before (+) or behind (-) this line.

| | House | Really from z to z | Floors | High | Off the line | From z to z in our map | Middle in our map (x, z) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| W1 | Red corner house | 1712.6 to 1717.4 | 4 | 16 m | -0.05 | 1710.7 to 1717.1 | -1547, 1714 |
| W2 | Meo Thai | 1717.4 to 1722.7 | 2 | 7.4 m | -0.15 | 1717.1 to 1723.3 | -1545, 1721 |
| W3 | Shee C.J.S. | 1722.7 to 1727.4 | 2 | 7.4 m | -0.25 | 1723.3 to 1728.6 | -1545, 1727 |
| W4 | Shiok, green | 1727.4 to 1734.1 | 2 | 9.0 m | -0.25 | 1728.6 to 1734.1 | -1545, 1732 |
| W5 | White hotel, set back | 1734.2 to 1746.3 | 5 | 20 m, stairs 23 m | -4.6 | 1734.2 to 1745.7 | -1545, 1741 |
| W6 | Pawn shop | 1745.8 to 1752 | 2 | 9.5 m, red block behind it 22 m | -0.4 | 1745.6 to 1752.3 | -1543, 1750 |
| W7 | Daisheng, north half | 1752 to 1758 | 2 | 9.5 m | -0.3 | 1752.3 to 1758.3 | -1545, 1756 |
| W8 | Daisheng, south half | 1758 to 1764.3 | 2 | 9.5 m | -0.3 | 1758.6 to 1764.4 | -1545, 1763 |
| W9 | Visony | 1764.3 to 1769.35 | 2 | 10.3 m | -0.3 | 1764.4 to 1770.3 | -1545, 1769 |
| W10 | The Hungry Tapir | 1769.35 to 1776.3 | 2 | 7.2 m | -0.2 | 1770.3 to 1776.6 | -1544, 1775 |
| W11 | Pink house | 1776.3 to 1782.2 | 2 | 7.5 m | -0.1 | 1776.6 to 1783 | -1543, 1781 |
| W12 | Old cream house | 1782.2 to 1788.65 | 2 | 7.6 m | -0.1 | 1783 to 1789.2 | -1531, 1787 |
| W13 | Bubble Bee Cafe | 1788.65 to 1794.6 | 2 | 8.1 m | -0.12 | 1789.2 to 1795.5 | -1531, 1793 |
| W14 | Lo & Behold | 1794.6 to 1800.95 | 2 | 7.5 m | -0.12 | 1795.5 to 1801.7 | -1530, 1799 |
| W15 | Gui Gui BBQ | 1800.95 to 1807 | 2 | 7.5 m | -0.1 | 1801.7 to 1807.9 | -1530, 1805 |
| W16 | Da Bao | 1807 to 1813.05 | 2 | 7.5 m | -0.1 | 1807.9 to 1812.9 | -1530, 1811 |
| W17 | Shibui | 1813.05 to 1819 | 2 | 7.4 m | -0.05 | 1812.9 to 1819.1 | -1529, 1816 |
| W18 | Restoran Atas | 1819 to 1823.9 | 2 | 8.4 m | +0.1 | 1819.1 to 1825.4 | -1529, 1823 |
| W19 | Cream and teal, north half | 1823.9 to 1837, one house | 2 | 8.3 m | -0.1 | 1825.4 to 1829.7 | -1530, 1828 |
| W20 | Cream and teal, corner | 1823.9 to 1837, one house | 2 | 8.3 m | -0.1 | 1829.7 to 1836.3 | -1529, 1833 |
| E1 | Ganzhou Girl, corner | 1709.7 to 1716.5 | 2 | 8.0 m | -0.05 | 1709.7 to 1723.4, both | -1510, 1716, one outline with E2 |
| E2 | Ascend Silver | 1716.5 to 1723.1 | 2 | 8.0 m | -0.05 | as E1 | as E1 |
| E3 | Nu Lycie, yellow | 1723.1 to 1729.4 | 2 | 9.0 m | +0.2 | 1723.4 to 1729.2 | -1496, 1724 |
| E4 | Resing, rainbow | 1729.4 to 1735.4 | 2 | 8.0 m | 0 | 1729.2 to 1735.3 | -1495, 1730 |
| E5 | Shiok, green | 1735.4 to 1741.4 | 2 | 7.8 m | -0.2 | 1735.3 to 1741.4 | -1495, 1737 |
| E6 | Paradise City | 1741.4 to 1746.6 | 2 | 7.7 m | -0.15 | 1741.4 to 1746.6 | -1494, 1742 |
| E7 | Old grey house | 1746.6 to 1751.5 | 2 | 7.7 m | -0.15 | 1746.6 to 1751.5 | -1494, 1747 |
| E8 | Kiddie Love | 1751.5 to 1756.8 | 2 | 7.6 m | 0 | 1751.5 to 1756.8 | -1493, 1752 |
| E9 | My City Hotel, north half | 1756.8 to 1767.3, one house | 6 | 20 m, low front 4.4 m | 0 | 1756.8 to 1761.8 | -1493, 1758 |
| E10 | My City Hotel, south half | 1756.8 to 1767.3, one house | 6 | 20 m, low front 4.4 m | 0 | 1761.8 to 1767.6 | -1492, 1763 |
| E11 | Sky City Beauty World | 1767.3 to 1773.3 | 2 | 8.4 m | -0.15 | 1767.6 to 1773.3 | -1492, 1769 |
| E12 | Junk cafe, roof terrace | 1773.3 to 1779.4 | 2 | 8.5 m | -0.2 | 1773.3 to 1779 | -1491, 1774 |
| E13 | YU Hotel, two old houses | 1779.4 to 1791.1 | 2 | 7.9 m, white block behind it 24 m | -0.35 | 1779 to 1791 | -1490, 1783 |
| E14 | Luen Wah | 1791.4 to 1797.3 | 2 | 8.2 m | -0.4 | 1791 to 1797.5 | -1489, 1792 |
| E15 | Nine Dragon, blue | 1797.3 to 1803.1 | 2 | 7.9 m | -0.3 | 1797.5 to 1803.2 | -1489, 1798 |
| E16 | Pik Wah | 1803.1 to 1809 | 2 | 7.8 m | -0.3 | 1803.2 to 1809.3 | -1488, 1804 |
| E17 | Durich, green | 1814.8 to 1820.9 | 2 | 7.7 m | -0.3 | 1814.1 to 1820.8 | -1487, 1816 |
| E18 | Low shops | 1821 to 1831.9 | 1 | 3.4 m, office behind them 19 m, stairs 26 m | 0 | 1820.8 to 1831.6 | -1486, 1825 |
| E19 | Breakfast Spot | 1832.1 to 1838.4 | 2 | 9.0 m | 0 | 1831.6 to 1838.4 | -1486, 1834 |

## The road and the ground

Seen from above in the pictures of June 2026, the east kerb in those of 2021. "Out" is the distance from the west line, in metres. The east line is at 14.0.

| Out | What is there |
| --- | --- |
| 0 to 2.1 | west pavement of pale slabs with a pale kerb, 0.1 m over the road. South of z = 1795 it is 2.5 wide |
| 2.5 to 2.95 | one yellow line, 0.2 wide: at 2.5 near the gate, 2.7 at z = 1760, 2.95 at z = 1818 |
| 2.1 to 9.35 | the road, two lanes, both **towards the gate**. A thin broken white line at 6.0, only from z = 1810 to 1838 |
| 9.35 to 11.5 | parking bays with yellow marks like a T, one every 6.0 m from z = 1729.6 to 1801.7, with a short dash in the middle of each. Again from z = 1822.7 to 1833.7, there from 8.95 on |
| 12.1 | a high kerb, then the floor before the shops, **0.45 m over the road** |

- **Wider pavement in the east at three places,** each with a yellow line along its kerb. At the corner of E1: at 8.85 up to z = 1721.5, then out to 9.7 at 1723.5; posts and motorbikes stand there. At Lorong Petaling 2: from 11 at z = 1802 to 9.1 at 1807,
  along to 1819.5, back to 10.4 at 1821; posts and plants. At Jalan Balai Polis: from 10.9 at z = 1834.8 to 8.4 at 1837.2.
- **At the gate:** stop lines at z = 1714.4 (west lane) and 1713.8 (east lane), each 0.35 wide. On both lanes an arrow to the left, into Jalan Sultan, at z = 1717 to 1718.
- **The real street is almost level:** six houses in a row have their windows at the same height, over 37 m, to 0.1 m.

## Each house in metres

z is written without 1700: 33.5 is z = 1733.5, and 103.2 is z = 1803.2. "Across" is a sign that hangs over the street, "out" how far it reaches. Colours are those of the drawing.

### West side

**W1, red corner house** (`#b9534c`, 4 floors). Front z 12.6 to 17.4. Flat roof edge 15.95. One wide window with a white grid on each floor: z 13.4 to 16.5, 12.65 to 14.05 and 9.05 to 10.35; first floor z 14.1 to 16.3, 5.2 to 6.55. Red
slab 3.45 to 3.95 with the blue street sign, z 14.6 to 15.9. Below it an open shop and a grey shutter. Across: "Native Product" at z 12.5, 0.1 to 1.6 out, 7.35 to 9.85; a yellow foot, "Massage", at z 17.3, up to 1.3 out, 4.2 to 6.55.
Until 2025 a long red board hung here. In June 2026 only its steel frame is left.

**W2, Meo Thai** (`#333b3b`). Roof edge 7.45. Three round arches with white frames, 1.1 wide, 4.75 to 6.55, middles z 19.0, 20.4 and 21.9. Board with light bulbs z 17.3 to 22.25, 3.9 to 6.1. White band 3.25 to 3.75, white pillar z 17.4 to 17.9.

**W3, Shee C.J.S.** (yellow `#d9b550`, cream `#ead9a2`). Eaves 7.45, band 7.1 to 7.35. Three dark windows, 0.9 wide, 4.77 to 6.01, middles z 23.5, 25.0 and 26.5, arches over them up to 6.95. Red board z 22.3 to 26.5, 3.3 to 4.3.
Across: a red sign at z 26.8, 1.0 out, 4.4 to 6.95. Yellow column z 23.8 to 24.4. Air-con box at 4.35.

**W4, Shiok** (olive `#8f9c7e`). Parapet to 9.05, corner posts 9.15, a shelf 8.15 to 8.55 on small blocks, 0.5 out, frieze 7.55 to 7.8. Windows 4.8 to 6.95, z 29.05 to 29.95, 30.8 to 31.75, 32.6 to 33.55; half columns at z 28.5, 30.25 and 32.1.
Field with the name 3.8 to 4.77, white letters z 29.45 to 32.35, 3.9 to 4.55. Ledges 3.1 to 3.8, opening under 3.0. Across, at the wall to W3: a pale blue sign like a gift box, 2.35 to 3.15.

**W5, white hotel** (`#edeeeb`, 5 floors, pink and called Hotel Petaling in 2021). It stands 4.6 behind the row. Glass front z 34.2 to 43.3, about 20 high, panes 1.22 wide and 1.73 high with lines at 6.85, 8.55, 10.3, 12.05 and 13.75, foot of the
glass 3.55. A cream ring, 7.3 wide, middle z 39.4, foot 9.7, widest at about 13.65. In it a flower of metal, z 38.2 to 40.9, from 10.25 up. White stair tower z 43.3 to 46.3, about 23 high, with slots 5.75 to 6.3, 6.8 to 7.7, 9.1 to 9.65,
10.15 to 11.05 and 12.35 to 12.85; over it a slanting grey roof plate, front edge about 25.2. Ground floor: shop window z 39.9 to 43.3, 1.0 to 2.75, door z 43.7 to 44.4, white wall to 3.55. Before it a paved yard. On the line of the street a beige
gate beam z 34.6 to 45.0, 2.95 to 3.45, posts 0.4 wide. Bamboo at the north side.

**W6, pawn shop** (red `#ad4040`, green `#2f6f5b`). Opening under 4.0, green ledge 4.7 to 4.95, names 5.0 to 5.55, sill 5.62 to 5.82. Three green double windows 5.85 to 7.65, z 47.05 to 48.0, 48.6 to 49.7 and 50.2 to 51.35; four green half columns at
z 46.6, 48.3, 49.95 and 51.66, up to 8.3. Frieze 8.35 to 8.65, blocks to 9.1, green top edge 9.05 to 9.55. Ground floor of grey granite: shutter with an arch z 48.75 to 50.65, side door z 47.4 to 48.1. Signs "Pajak Gadai" and "Pawn Shop" across.
**Behind it,** 5.8 back, a red block, about 21.7 high, with green hoods over its windows and a green roof of lattice.

**W7 and W8, Daisheng** (blue `#3179ba`). Two equal halves, a double pilaster between them, z 57.45 to 58.6. Opening under 4.15, board 4.25 to 5.5, 0.7 out, ledge 5.75 to 5.95, three windows on each half 5.95 to 8.15, capitals 7.95 to 8.25, cornice
8.55 to 9.55 with blocks. Behind it a dark roof edge, up to 10.75.

**W9, Visony** (red-brown `#8d4b47`). Opening under 4.15, board 4.4 to 5.75, 0.6 out. Four air-con boxes 6.05 to 6.75. Three pairs of windows up to 8.05, middles z 66.0, 67.5 and 69.0. Cornice from 8.35, top 10.25 to 10.55. Column z 64.9 to 66.3. Its bare dark red
side wall stands over W10 and W11.

**W10, The Hungry Tapir** (yellow `#dfcb4b`). Eaves 7.2. Three windows with round heads, 0.9 wide, 3.85 to 6.5, middles z 71.6, 73.3 and 75.0, white frames to 6.91. Ledge 3.35 to 3.75, opening under 3.05. Pier z 69.4 to 70.9. A round sign, 1 m, 4.75 to 5.75.

**W11, pink house** (`#e3d5cf`, edge `#deb3b6`). Eaves 7.5. Three windows 3.82 to 6.52, middles z 78.1, 79.65 and 81.15. Sill 3.42 to 3.75.

**W12 to W17, the old cream row** (cream, brown shutters). Six houses alike, 6.05 to 6.1 wide. Each has two tall windows, 1.1 wide, 3.8 to 6.45, and a small one between them, 4.75 to 6.05. Hoods 6.9, cornice 6.95 to 7.55, band 2.95 to 3.75, opening under 2.95.

| | Tall windows, z | Small one, z | What is different |
| --- | --- | --- | --- |
| W12 | 83.7 to 84.8, 86.3 to 87.4 | 85.2 to 85.9 | plants hang over the shop |
| W13, Bubble Bee Cafe | none | none | a new white front, top 8.15: a painted panel 6.0 to 8.15 (a face, leave it out), a dark window with slats z 89.8 to 93.1, 4.68 to 5.82 |
| W14, Lo & Behold | 96.1 to 97.2, 98.55 to 99.65 | 97.55 to 98.2 | |
| W15, Gui Gui BBQ | 102.15 to 103.25, 104.75 to 105.85 | 103.7 to 104.3 | black banner z 101.8 to 104.7, 4.2 to 6.4; white board 2.85 to 3.9 |
| W16, Da Bao | 108.2 to 109.3, 110.7 to 111.8 | 109.7 to 110.3 | purple banner across, black oval sign 2.45 to 3.65 |
| W17, Shibui | 114.3 to 115.35, 116.7 to 117.7 | 115.8 to 116.45 | brown letters 2.82 to 3.15, plants |

**W18, Restoran Atas** (`#dedcd5`). Top 8.45, cornice 7.85 to 8.45. Three windows with round heads 4.95 to 6.85, arches to 7.35, middles z 120.0, 121.7 and 123.4. White board 3.1 to 3.85, opening under 2.9. Across: a black sign, about 5.35 to 7.05.

**W19 and W20** (cream `#e2dabf`, teal `#3f98ab`, dark green `#1f4d3f`). One house, z 123.9 to 137.0. Seven windows with teal slats 5.2 to 6.95, arches to 7.42. Pilasters with leaves 4.45 to 6.85, one every 1.8, the first at the corner, z 136.75. Dark green cornice 3.79 to 4.19,
cream band 3.1 to 3.79, opening under 2.85. Upper cornice 7.92 to 8.32. Below an open walkway with square piers. A gable wall to Jalan Balai Polis.

### East side

**E1 and E2, Ganzhou Girl and Ascend Silver** (orange `#cf6b34`, white frames, green windows `#45705a`; cream in 2021). One roof edge at 8.0 over both. Thick piers z 9.7 to 10.6 and 16.5 to 17.4. Windows 5.05 to 6.2, arches to 6.87, z 10.7 to 11.9, 13.0 to 14.0, 14.9 to 15.9,
17.4 to 18.5, 19.3 to 20.4 and 21.2 to 22.2. Boards 3.75 to 5.05, z 10.0 to 14.8 and 16.6 to 22.8. Dark green awnings, lower edge 3.0.

**E3, Nu Lycie** (yellow `#e6bf38`, white columns). Roof edge 8.9 to 9.05. Three openings 4.71 to 7.17, z 23.75 to 24.97, 25.49 to 26.67 and 27.22 to 28.35, over each a half-round fan, 1.38 wide, 7.35 to 8.1. Board 3.7 to 4.8, z 22.95 to 28.75. Opening under 3.45. Pink flowers, yellow lanterns.

**E4, Resing Party Shop** (teal in 2021). Stripes over walls and windows: red to z 30.7, yellow to 32.2, green to 33.0, blue to 34.35, violet to 35.4. Windows 4.96 to 6.78, z 29.88 to 30.92, 31.64 to 32.72 and 33.42 to 34.43. Board 3.5 to 4.6. Eaves 7.9 to 8.0, opening under 3.05.

**E5, Shiok** (grey-green `#7b8270`). Windows 4.7 to 6.57, slats from 5.54 up, z 36.19 to 37.38, 37.79 to 38.97 and 39.39 to 40.57. White letters 3.9 to 4.47, z 37.13 to 39.64. Eaves 7.76, opening under 3.5.

**E6, Paradise City** (blue `#5f7699`). Windows 4.61 to 6.0, z 42.24 to 42.96, 43.31 to 44.44 (round head up to 6.62) and 44.83 to 45.53. Eaves 7.7. A flower of neon tubes z 43.4 to 45.2, 3.4 to 4.7. An awning of old metal sheets, 3.0 to 3.4, runs from the middle of E5 to the end of E7.

**E7, old grey house** (`#9a9ca3`). Windows 4.67 to 6.05, z 47.22 to 47.91, 48.43 to 49.29 and 49.82 to 50.43. A small gable 6.28 to 6.8, plaster comes off. Eaves 7.72, ledge 4.2 to 4.57, opening under 2.8.

**E8, Kiddie Love** (pale yellow `#e6d6a0`). Three windows with white slats 4.7 to 5.86, z 52.24 to 52.95, 53.28 to 54.45 and 54.79 to 55.55. Board 3.21 to 4.5, a second one 2.0 to 2.8. Top 7.5 to 7.75. Across, at the wall to E9: a red sign of the hotel, 4.5 to 6.9.

**E9 and E10, My City Hotel.** Low front (`#d3c697`) 4.4 high: red board z 58.96 to 65.33, 2.76 to 3.97, a steel frame 2.05 to 2.33, shutters. **The block** stands 4.9 back, z 56.2 to 67.5, 6 floors, about 20.0: three bays between red-brown posts (`#9c4c45`), yellow bands (`#d6cda3`)
6.25 to 7.9, 9.7 to 11.4 and from 12.9, one floor every 3.45. A red sign board on the roof. South wall beige and stained.

**E11, Sky City Beauty World** (white `#e9e9e2`, light green edge). Two windows 4.64 to 6.85, z 68.64 to 69.68 and 70.58 to 71.6. Board 3.11 to 4.36. Roof edge 8.2 to 8.45.

**E12, Junk** (white `#e9e8e3`, blue shop front). Three black windows with round heads 4.64 to 7.05, z 73.85 to 75.03, 75.65 to 76.8 and 77.4 to 78.5. Ledge 3.04 to 3.8, cornice 7.55 to 8.04. A terrace on the roof: wall to 8.55, rail to 9.4, a frame of wood.

**E13, YU Hotel** (white `#edebe5`, red-brown `#94483e`). Two old houses, a pier between them z 84.5 to 85.5. Six windows 4.7 to 6.9, z 79.98 to 81.07, 81.62 to 82.75, 83.3 to 84.44, 85.87 to 87.01, 87.6 to 88.7 and 89.28 to 90.36. Brick fields 3.85 to 4.7, ledge 3.6 to 3.85, opening under 2.83.
Eaves 7.94. **The block** stands 6.5 back, z 78.0 to 89.8, about 7 floors, about 24.0: white frames with a ledge at 17.0, red-brown panels, dark screens. Our map has one outline for all of it, 15.9 m high.

**E14, Luen Wah** (grey `#b3b0aa`). Windows 4.99 to 6.89, z 92.09 to 93.13, 93.68 to 94.84 and 95.35 to 96.39, brick below them from 3.9. Board 3.0 to 3.9. Eaves 7.94 to 8.24, opening under 2.9.

**E15, Nine Dragon** (bright blue `#2f63c6`, pale green in 2021). Windows 4.37 to 6.9, arches to 7.3, z 97.92 to 98.96, 99.56 to 100.6 and 101.18 to 102.27. Board 3.03 to 4.25. Eaves 7.9.

**E16, Pik Wah** (cream `#e9dfb4`, brown shutters). Windows 4.49 to 6.83, z 103.73 to 104.79, 105.32 to 106.39 and 106.88 to 107.93. Ledge 3.6 to 3.9, board 3.06 to 3.6, opening under 3.0, shutter z 103.9 to 107.8. Eaves 7.8. After it Lorong Petaling 2, with a small tiled roof and
its name over the entrance, about 3.3 to 3.9.

**E17, Durich** (green `#5fa482`, yellow in 2021). Windows 4.56 to 5.8, arches to 6.6, z 115.72 to 116.83, 117.26 to 118.41 and 118.8 to 119.96. Board 3.8 to 4.63, grille 2.6 to 3.7, green awning 1.7 to 2.5. Eaves 7.7. A big durian on the roof, 7.0 to 8.9.

**E18, low shops.** One floor, roof edge 3.3 to 3.45, boards 2.2 to 3.15: "Akademi" to z 123.0, "Endless" to 127.0, "Weillie Trading" to 131.0. **Behind them,** 4.8 back, Wisma Leung Kai Fook: an orange stair tower (`#d98f4a`) z 120.5 to 123.1, about 26.4, and a cream office block (`#ddd0b8`)
z 123.1 to 132.2, 5 floors, about 19.2, four bays of 2.3, one floor every 3.55, orange heads over the windows, a grey band with the name 17.7 to 19.2.

**E19, Breakfast Spot** (white `#ecebe6`, green `#4f8f6e`). Top about 9.0, ledge 7.3 to 7.6. Three openings with rails and green arches 4.6 to 7.0, z 132.9 to 134.1, 134.7 to 136.8 and 137.2 to 138.4. Board 3.1 to 4.4, opening under 2.7.

### The two sides on Jalan Sultan (30 January 2025)

One sees them first when one comes out of the gate. "Along" is counted from the corner with Petaling Street.

**W1, long red side, about 24 m** (28.8 m in our map). Top as at the front.

- Third floor: windows 13.15 to 14.1, along 1.4 to 2.9, 6.9 to 8.4, 9.55 to 10.9, 12.6 to 14.2, 15.8 to 17.4 and 19.5 to 21.2; two small ones at 3.6 to 4.2 and 4.9 to 5.4.
- Second floor: windows 9.35 to 10.42, along 6.9 to 8.4, 9.4 to 10.8, 12.5 to 14.0, 15.4 to 17.0 and 18.7 to 20.4; small ones at 3.4 to 4.1, 4.7 to 5.3, 21.8 and 23.
- First floor: windows 5.65 to 6.75, along 16.1 to 17.7 and 19.5 to 21.2. The board hides the rest.
- White bars, long shallow bands with a sill and a lintel round each row of windows. Board "Malaysia Titbits & Dry Fruits", red with yellow letters, along 0.65 to 13.5, 5.15 to 6.95, 0.7 out. The red wall ends at 3.65; below it an open walkway with paper lanterns.

**E1, about 7.5 m** (11 m in our map), two shops, the second from 4.0 on. Grey-white wall in January 2025. Two windows as on the front, along 1.4 to 2.75 and 3.45 to 4.4, the second with shutters. Blue boards 3.6 to 4.7, "Ascend Silver Trading" 1.7 to 4.05 and "Filem Konica" 4.1 to 7.8, with
"Pak Tai Photo Studio" above it. Green awnings, lower edge 2.9, 1 out. The tiled edge of the roof hangs over at the corner. The next house, cream, belongs to Jalan Sultan.

## Not known, so please check

- The colour of the side of E1 today, and whether the long red board on the side of W1 is still there. It was seen last on 30 January 2025.
- W5: the top of the ring, and the exact shape of the roof plate.
- The roofs behind the fronts, and the backs of the houses: one does not see them from the street.
- What the shops look like inside. The goods in the drawing are made up.
- Which shops are there today. The newest pictures are of 4 June 2026.

## What is wrong in our city today

Looked at in the 3D city on 29 December 2026.

- **Heights:** every house is 12.1 m high, E13 15.9 m. Really the old ones have 7 to 10 m and the tall blocks 16 to 26 m. A row of shops gets the same number of floors, see [heights](../handover/heights.md).
- **Fronts:** three floors everywhere, plain walls, made-up shops.
- **The road** is 7 m wide and lies 1 to 2 m too far to the east. It has a pavement on the west side only.
- **The ground** rises by 1.7 m from z = 1720 to 1820, and by 0.7 to 1.2 m from the west to the east fronts. So the shops of the east side stand on a bare wall, up to 1 m over the road. For Jalan Panggong that was settled with `level` in its `plan.js`.
- **Walls between houses** are up to 1.5 m off on the west side (W18/W19) and 0.7 m on the east side (E17). The corner of W1 is 1.9 m too far north.
- **Outlines:** E1 and E2 are two houses, but one outline in our map. E9 and E10 are one house with two outlines, W19 and W20 too.

## When the owner says yes (a proposal)

1. First what costs nothing, for all 39 houses at once: the heights (`tall`), the line of the fronts (`corners`), the road (`roads`, `broad`) and level floors. So the parts fit together. Jalan Panggong shows how, see `SITES` in
   [shared/stations.js](../../shared/stations.js) and `level` in [panggong/plan.js](../../src/stations/panggong/plan.js).
2. Then the fronts of part 1, with [the kit](../../src/stations/kit/README.md), one file for the part. Pictures of before and after for the owner, by day and by night.
3. Then parts 2 to 4, one after the other. Each gets a drawing as fine as that of part 1 before.

## To compare in the 3D city

From these places the pictures were taken. Heights are over the road.

| Picture | At (x, height, z) | Looking at | Opening of the lens, up and down |
| --- | --- | --- | --- |
| 4 June 2026, part 1 | -1521.6, 3.5, 1734.1 | -1525.5, 6.5, 1704.3 | 37.1° |
| 4 June 2026, part 2 | -1518.6, 3.4, 1761.2 | -1523.1, 5.1, 1731.5 | 37.1° |
| 4 June 2026, part 3 | -1515.3, 3.3, 1793.3 | -1518.8, 4.6, 1763.5 | 37.1° |
| 4 June 2026, part 4 | -1511.8, 3.2, 1845.2 | -1511.8, 3.6, 1815.2 | 37.1° |
| 30 January 2025, Jalan Sultan | -1497.2, 2.0, 1702.8 | -1526.8, 3.75, 1707.9 | 40.6° |
