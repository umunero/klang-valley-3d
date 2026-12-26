# Tools for rooms below ground

Made for the MRT station Bukit Bintang (KG18A, [issue 61](https://github.com/umunero/klang-valley-3d/issues/61)) on 25 and 26 December 2026. They came here as they were used, so
that sessions in the cloud have them. For a quick look take `npm run look` first, see [look.mjs](../look.mjs).

**In the cloud** (26 December 2026, four processors, no graphics chip): `npm ci` 3 seconds, `npm test` 3 minutes, `npm run build` 1 second. `npm run look` with one picture 27 seconds,
`game.mjs` with one picture 35 seconds, `jumpback.mjs 1 AF` 8 seconds. `aim.sh`, `stroll.mjs` and `search.sh` were not tried there.

**Without a graphics chip** put `SOFTWARE=1` before the command. In the cloud the tools see it by themselves. Tried on the Mac with the chip switched off:

- `game.mjs` and `aim.sh` work. The start takes half a minute, a picture 2 to 5 seconds. Pictures with and without the chip differ by about 4 of 255: the soft shadows in the corners.
- `stroll.mjs` works too, but slowly: from platform 1 out through Pintu C in a minute and a half instead of half a minute. Take `EVERY=6`. For longer walks and for trips there are other
  tools in the folder `scripts/robot` of the branch `test-tools`.
- `search.sh` was not tried. It draws many hundreds of small pictures, so take `ATONCE=1` and only the set you need.

Start everything in the folder of the game. The tools with a browser need the still server, and it has to be started again after every change of the code:

```
npx vite --mode still --port 5190 --strictPort
```

`PAGE=http://localhost:<port>/` names another one. Places are always `[u, y, v]`: metres along the platforms, over the lower rails, and across them. In the code they are in
`src/stations/bukitbintang/plan.js`. Platform 2 lies at y 1.05, platform 1 at 14.55, the hall at 21.

## Without a browser: seconds

| Tool | What it does |
| --- | --- |
| `inplane.mjs [plain]` | **Faces that lie in one plane and look the same way: they flicker.** With both lines of code and the real distance. `LESS=0.0011` (metres apart), `TOP=24`, `NEAR='u y v reach'`. `plain`: as on weak devices |
| `ray.mjs '[["name", [u, y, v] eye, [u, y, v] through, metres]]'` | Every surface along a line of sight, front or back. The quick answer to "is that a slit?" |
| `jumpback.mjs <platform 0 or 1> [Pintu letters]` | Walks from every door to every Pintu with the guide, at 30, 10 and 5 pictures a second, and lists where its arrow goes back and by how many degrees it turns then |
| `sway.mjs <in or out> <platform 0 or 1> [Pintu letters]` | **The same with people who do not walk quite straight**, also on the way in. This finds more: with straight walks the fault seemed to be gone. Turns back, all swings, seconds a walk. `SEEDS=4`: more walks, `TURN=30`: from how many degrees on, `TOP=8`: lines |
| `jumpone.mjs <platform> <Pintu> <door> <pictures a second> <speed>` | One such walk, target by target. 0 is platform 2, 1 is platform 1 |
| `solid.mjs u0 u1 v0 v1 height step` | A small map of what is solid around a place |
| `print.mjs [plain]` | A fingerprint of all that is drawn: did a change of the code change anything? |
| `weak.mjs <folder of the game>`, `weak2.mjs <folder> <out.json>` | Triangles on weak and strong devices, by mesh, or by colour, kind and height |
| `plane.mjs <u> [y0 y1]` | Every face that lies square to the platform at that place, with the line of code that draws it |
| `flicker.mjs [plain]` | The older one of `inplane.mjs`, with `tests/flicker.js`. `3a4046 \| 101214` is a false alarm: two kinds of door leaves |
| `pairs.mjs <before> <after> <out.jpg or -> <width> [names]` | Two folders of pictures side by side, with the mean difference of 255. Under 0.5 is the same picture |
| `diff.mjs <before> <after> <out.jpg> <names>` | Before, after, and where they differ |
| `grid.mjs <out> <columns> <width> <pictures>`, `crop.mjs <picture> <out> x0 y0 x1 y1 [scale]` | One sheet of many pictures, one piece of a picture |
| `wallrgb.mjs <folder> <views.json> <names>` | The colour at known places of a picture, here of the red wall below the stairs of Pintu C. To set beside a photo |

## With a browser

| Tool | What it does |
| --- | --- |
| `game.mjs <views.json> <folder> <high, medium or lowest> [names]` | Pictures from the game. `W`, `H`: size. `AFTER="$(cat x.js)"` runs a script in the page after them and prints what it gives back, `SAVE=<file>` writes it down |
| `aim.sh <views.json> <folder> [high or lowest]` | Pictures from any place to any place, and beside each the same **with all holes painted**: pink is the back of something, blue is nothing at all |
| `search.sh <folder> [port]` | **Finds slits and holes** in the whole station, 5 minutes with a graphics chip. `leaks.js` finds what is seen from behind, `gaps.js` narrow gaps up to 3 cm between two pieces that should meet. Both look from hundreds of places in six directions. Sets: platform0, platform1, rides (the escalators), ways (the stairs), hall. `ATONCE=1`: one after the other |
| `newones.py <old.json> <new.json>`, `nearones.py <folder> <old> u0 u1 y0 y1 v0 v1` | Only what a search finds now and did not find before, and only what lies in a box |
| `tops.py <found.json> <aims.json> [n]` | The strongest finds as views for `aim.sh` |
| `who.js` | Which object the holes belong to |
| `aim.js`, `leaks.py` | Parts of `aim.sh` and `search.sh`: the camera with the painted holes, and the list of what was found. `TOP=30 python3 scripts/rooms/leaks.py <found.json>` shows more of it |
| `stroll.mjs "1>C,C>2" <folder> <high or lowest>` | **Walks through the station with the real camera**, as the guide points, with a picture every second (`EVERY=2`: every two). 1 and 2 are the platforms, letters the Pintu. At the end it lists every new target of the arrow |
| `studio.mjs <views.json> <folder> [names]` | The same as `game.mjs` in the studio `dev/rooms.html`, without the city: ready in 2 seconds with a graphics chip. `PAGE=http://localhost:5190/dev/rooms.html` |
| `cost2.js`, `cost3.js` with `cost3.py` | What the mirrors cost, and which part of their program is slow. Only with a graphics chip, so not in the cloud |

A view for `game.mjs` and `studio.mjs`: `{ "level": 0 or 1, "to": "east" or "west", "at": [u, height over that platform, v], "turn": degrees to the right, "tilt": degrees up, "fov": degrees }`.
A view for `aim.sh`: `{ "level": 0 or 1, "eye": [u, y, v], "at": [u, y, v], "fov": degrees }`. Lists are in `views/`; `film.json` has the places where the cameras of films stood.

## The camera of a photo

`camera/cam2.mjs` works out where a camera stood, from lines in the photo whose place one knows: `fit({ points, lines, ups }, prior, starts)`. Then every other place on a known wall or
floor can be read from the photo, and `camera/likefilm.mjs` turns the camera into a view for `aim.sh`, to lay the game beside it. Good rulers in this station: columns (every 11.3 m), train
doors (5.65 m), the black fields before them, the white beams. `cam.mjs` and `fit.mjs` are the same with a simpler lens. The photo itself never goes into the repository.

## What went wrong before

- Moving a face by 4 mm so that it does not flicker can open a slit of 4 mm somewhere else. Search again after it.
- Railings, glass doors and handrails are always in the list of `gaps.js`, and `leaks.js` calls a thin joint in glass a hole. Those are none.
- Tiny coloured dots at an edge are a slit, not bad smoothing: one looks past a piece at something bright behind it.
- Test the branch joined with the newest ones of the others before saying "finished". Three faults showed only there.
- What a mirror costs: measure with and without it in turns, two rounds, and compare what it **adds**, not the whole picture.
- `node --test` without file names runs all tests. A script whose lists were empty ran the whole suite five times at once.
