# Only what can be seen is drawn (issue 27, 28 December 2026)

The graphics chip has less to do, and the picture is the same. Before, a whole map tile, a whole street or a whole station was drawn as soon as a small piece of it was
in the picture, and once more for the shadows of the sun. Now only the pieces are drawn that are in the picture or in the shadow.

## What it brought

Triangles for one picture with its shadows, counted at Lot 10 with `node scripts/weigh.mjs medium lowest`, in eight directions:

| Level | Place | Most, before | now | Mean, before | now | Calls, before | now |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| medium | street before Lot 10 | 366,590 | **255,340** | 333,003 | 235,788 | 209 | 184 |
| medium | platform, left | 424,299 | **310,021** | 367,357 | 270,777 | 209 | 190 |
| medium | platform, right | 433,043 | **316,884** | 377,004 | 279,911 | 206 | 187 |
| lowest | street before Lot 10 | 138,458 | **74,042** | 119,131 | 65,248 | 78 | 81 |
| lowest | platform, left | 162,437 | **92,744** | 133,340 | 78,795 | 71 | 77 |
| lowest | platform, right | 159,028 | **92,221** | 129,783 | 75,400 | 71 | 77 |

So the aim of 330,000 on "medium" is reached, in the street and on the platform. It holds for the whole city, not only for this place: at ten stations, 135 views on each
level, there are 27 % fewer triangles on "medium" and 39 % fewer on "lowest", with as many calls as before. The small things at Lot 10 keep their shadows.

## How it works

- **`src/world/sorting.js`** sorts the triangles of a shape into 16 x 16 squares, seen from above. The squares follow each other so that neighbours stay together (a Hilbert curve), and four of them
  are a larger square, up to the whole shape. Around what is in each square lies a box. This happens once, in the helpers for map tiles, and in pieces on the page for stations and tracks.
- **`src/world/squares.js`** looks at these boxes at every picture: outside of the picture, inside, or partly. Only in the last case the smaller squares in it are looked at. What follows
  each other in the list is drawn with one call. Up to 300 triangles that nobody sees are drawn along, because one more call takes as long.
- For the shadows the same is done with what the sun sees.
- The simple towers far away are sorted by map tile. Where a tile is loaded with all its houses, its towers are left out. Before, their list was written and sent anew each time.

## When you build something

- **`meshing(built, material)` does all of it by itself**, and so do the tracks and the map tiles. `meshOf()` and the signs have one box around everything.
- Glass is not sorted, because with things that one can look through it counts which one is drawn first. A thing with several surfaces (`divide()`) is not sorted either.
- Such a mesh may be put somewhere, but not turned or made larger: the boxes would no longer fit.
- The boxes have 0.1 m of air. A material that moves its points further needs more: see `SINK` in `distance.js`.
- `shape.drawRange` is only the first part of what is drawn. All of them are in `shape.parts`.
- `cutUp()` in `src/stations/index.js`, which cut the streets into pieces, is not needed any more and gone.

## Checked

- `tests/squares.test.js`: no triangle gets lost, and none that the camera or the sun can see is left out, from hundreds of places by chance: a map tile, stations, towers, the land far away.
  `tests/shortway.test.js`: for every further part exactly the same is set up on the graphics chip as for the first one, also in shadows.
- **Pictures, old against new, dot by dot:** ten stations, in the street, on the platform or in the hall, and from 140 m up, 135 views each time. At 11:00 on "medium" and "lowest", at
  20:00 on "low" and "high". 500 of 540 are the same in every dot. In the others at most 530 of 240,560 dots differ, nearly all of them far away: roofs, roads and fields that lie in one plane.
  Two runs of the old version differ from each other in the same dots: which of two such things wins depends on the map tile that came first. Where the tiles came in the same order, all 28 pictures of
  two stations were the same.
- **Work of the processor for one picture,** with nothing in its cache, at the monorail station Bukit Bintang, old and new in turns: "low" 0.395 and 0.382 ms, "lowest" 0.271 and 0.276 ms.
  So choosing costs nothing that could be measured.

**Not checked:** how much quicker a picture is on the Surface (the aim was 20 ms on "lowest") or on a phone. The cloud has no graphics chip.
