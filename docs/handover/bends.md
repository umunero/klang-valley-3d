# Bends: what came after pull request 121 (29 December 2026)

The map divides a street into pieces, and every piece ended square. Where two of them met at an angle, a wedge stayed open at the outside of the bend, and the grass showed through
it. Two sessions mended that at the same time. [Pull request 121](https://github.com/umunero/klang-valley-3d/pull/121) went into `main` first: what was wrong and how it works stands in
[job 16](../NEXT.md#16-faults-in-the-streets-of-the-whole-city). [Pull request 122](https://github.com/umunero/klang-valley-3d/pull/122) was then joined with it: the code of 121 is the
base, and what it did not have yet was added. This note is about these additions at the bends. Most of 122 is about junctions: [junctions.md](junctions.md).

## What was added

| What one saw | What the code does now, all in `src/world/roads.js` |
| --- | --- |
| A step in the road, the kerb and the rail where two pieces of different width meet, with grass beside it. At -1506, 906, for example, 10.2 m meet 7 m | The one that is less wide begins as wide as the other and gets narrow within 6 m at most (`NARROWS`): `more` in `trace()`, `beside()`. Each side does it for itself: where another road lies, the corner of the map stays |
| A gap in the rail of a raised road there, and a floor that is wider or narrower than the road | Both follow the edge as it is drawn: `extra()`, `floors()` |
| Asphalt missing at the inside of a bend, where one of the two pieces is too short to go around it. That can be at 163 places in the whole map | There both end square at the inside, and only the outside gets the slant: `tight` in `joints()` |
| Holes in very sharp bends where the ground has a fold | `slice()` took the wrong corners there |
| A bend with the wrong direction, because a piece of a few centimetres or a fold of the ground lies close to it | Such points do not count for the direction: `fold` in `trace()`, `arrival()` |
| Trees and grass in the corner of a bend, and in the middle of a street where two pieces meet | `src/world/plants.js` leaves these places free |

## When you change something

- `left` and `right` of a line are longer than 1 in a bend. `put()` shortens them for the light: the mesh cannot store more than 1.
- Where a road gets narrow its edge is `half + extra(line, i, k)` metres from the middle, not `half`.
- Where two pieces meet, each one is in the way of the rail of the other. `goesOn()` tells `blocked()` which road is no obstacle there, only within 8 m of that end (`NEXT`). Pavements and kerbs do not ask it:
  they are cut at the asphalt that is drawn, see [pavements.md](pavements.md).
- `lay()` may add corners of its own to the mesh. So the corner before the last one is not always the number before it.
- A road shorter than 35 cm (`SHORT`) is not drawn, and its neighbours meet instead. The points of the map lie 10 cm apart, and no two of them exactly 35 cm: so two tiles always agree on it.

## What is left

- **25 of 97,200 places still count as open** in the whole map (32 with pull request 121 alone). Seven of them were drawn, among them the largest: one sees no hole there, at most a notch of some
  centimetres at the edge.
- **Where a piece is too short to get narrow** the step of the map stays in the kerb. There is no gap in the road.
- Where two streets lie too close to each other on the map a kerb stood in the road, at 122 places. **That is mended**, see [pavements.md](pavements.md).
- 7 of 40,520 trees within 3 km still stand in a road (15 before), for example at -951.8, -1816.
- **One street lamp stands on a road**, at -11855.8, 5981.9. Found by a test, not looked at in a picture.
- **The ground still lies up to 20 cm over a road** near -2438, -1174. In the nine tiles in the middle that a test looked at, it is more than 3 cm too high at 182 triangles of the streets. Perhaps it is
  the known fault where a road begins to climb, see [job 16](../NEXT.md#16-faults-in-the-streets-of-the-whole-city). Measured on 29 December 2026 after pull request 139, not looked at in a picture.

## Checked

- `tests/turns.test.js` guards it with made-up streets: turns up to 178° to both sides, all ways in which two pieces can meet, different widths, raised, folds of the ground, borders of tiles, tiny and
  short pieces, trees. With the code of pull request 121 alone 8 of its 11 tests fail. `tests/bends.test.js`, from pull request 121, looks at nine tiles of the city.
- Pictures of 25 views before and after, some of them also by night and as weak devices see them:
  `node scripts/look-town.mjs scripts/views/bends-town.json --out=check-results/bends.jpg`. More words for it stand in that script.
- **Not checked:** a real phone, and how smooth it is. There is no graphics chip in the cloud.
