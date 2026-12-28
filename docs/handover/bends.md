# No grass in the road where it bends (28 December 2026)

The map divides a street into pieces, and every piece ended square. Where two of them met at an angle, a wedge stayed open at the outside of the bend, and the grass showed
through it. Now the two pieces share their corners, everywhere in the city. The map files are the same as before: it is done when a tile is built.

This is the first of the two faults of [job 16](../NEXT.md#16-faults-in-the-streets-of-the-whole-city). The second one, feet that stand in the ground, is still open.

## What it brought

Counted in the finished shapes of the whole map, 2,835 tiles, with 97,207 places where one piece goes on as the next. 34,799 of them have a turn of more than 3°.

| | Before | Now |
| --- | ---: | ---: |
| Places where the ground shows in the corner | 45,651 | **4** |
| of them on raised roads | 7,542 | 3 |
| Junctions with ground in them, of 320 where a piece of a few centimetres ends | 203 | 4 |
| Places with a kerb standing in the road | 240 | 220 |
| Trees in the asphalt, within 7 km of the centre | 74 | 27 |

It costs little: 1 % more triangles in the tiles around the traveller, and 5 to 8 ms more for each tile, in the background.

## How it works

- **`src/world/joints.js`** finds the places. A street goes on where exactly two pieces meet at a node of the map and neither stays back for a junction (`ta` and `tb` are 0),
  also at the border of two tiles.
- **`trace()` in `src/world/roads.js`** gives the last point of both pieces the direction in the middle between them, as every other point of a road has it. The surface, the kerbs, the
  pavements, the rails and the underside of a raised road follow by themselves.
- **From about 113° on**, the corner would stick out like the tip of an arrow. There both pieces end square, and the corner between them gets round (`round()`).
- **Where the two have a different width**, the one that is less wide begins as wide as the other and gets narrow within 6 m at most (`more` in `trace()`). At -1506, 906, for example, 10.2 m
  meet 7 m: without that there would still be steps in the kerb and grass beside them. Each side does it for itself: where another road lies, or where the piece is too short, the corner of the map stays.
- **Where one of the two is too short to go around the bend**, often because it stays back for a junction, the slant would take asphalt away at the inside of the bend that nothing else covers
  (`tight` in `joints.js`, 171 places in the whole map). There both end square at the inside, as before, and only the outside gets the slant.
- **Pieces of 0 to 30 cm** lie at many borders of tiles. They have no direction of their own (`STUB`), so they take it from their neighbours. If one ends in a junction, the surface of the junction
  reaches it. Before, a strip of grass went across the whole street there, for example at Bukit Bintang (0, 1210). Several roads can end at one spot in such a junction, so its surface is the outline around
  all their corners (`around()`), and not their corners by the angle as in other junctions.
- **Jalan Panggong** had its pieces in one line before, by hand (`roads` of `SITES`). That stays, and both work together. At its south end, where 9.6 m meet 6.4 m, the road gets narrow without a step now.
- **`floors()`** makes the floor for walking as large as the raised road looks.
- **`src/world/plants.js`**: no tree and no grass in these corners. Trees could also stand in the middle of a street where two pieces met, because the plan for the trees had half free squares there.
  All other trees are where they were, and so are the lamps: of 87,153 within 6 km three moved, by 5 to 68 cm.

## When you change something

- `left` and `right` of a line are longer than 1 in a bend. `put()` shortens them for the light: the mesh cannot store more than 1.
- A line across the road is not square to it at such an end. How far it reaches along the road stands in `lean`, for each side: the dots on the road, the kerbs and the pavements count their metres with it.
- `blocked()` takes the own line as its last argument. Then the piece behind the joint is no obstacle for the kerb.

## What is left

- **Three raised roads that turn back sharply** still end square: at -1712, 2399 and -1702, 2420 (under a metre high) and at -10767, 1115.
- **At -3730, 5730** the two ends lie 10 cm apart on the map itself. There a slit stays.
- **Footpaths** still end square. They have no nodes on the map, so nobody knows which one goes on as the next.
- **At 697, 5324 and at -10707, -898** two junctions lie almost on one spot, 10 cm apart or less. Some grass stays between them. There are only these two places on the map.
- **Other junctions have an older fault, and it is not about bends:** where a side road ends too close to the middle, the surface gets a notch, and the ground shows in it. That is so at 2,356 of 281,558
  junctions, 168 of them within 3 km of the centre and 22 of these larger than 1 m². Look at 1000, -2194. An idea: the outline of `around()` for all junctions. It changes junctions everywhere, so compare
  pictures first.
- 98 pieces are too short to get narrow. They keep the step of the map in the kerb, but no gap in the road.
- The kerbs that still stand in the road are an older fault: streets that lie too close to each other on the map.

## Checked

- `tests/bends.test.js` guards it, with made-up streets (turns up to 178° to both sides, all ways in which two pieces can meet, different widths, raised, tile borders, tiny and short pieces, trees) and with
  nine real tiles, also as weak devices see them. With the old code nine of its ten tests fail.
- Pictures of 25 views before and after, by day and by night, also for weak devices: `node scripts/look-town.mjs scripts/views/bends-town.json --out=check-results/bends.jpg`. More words for it stand in that
  script. Also Bukit Bintang station and the inside of a train: there nothing has changed.
- **Not checked:** a real phone, and how smooth it is. There is no graphics chip in the cloud.
