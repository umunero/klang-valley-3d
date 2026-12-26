# Rooms below ground: how to look at them, and what is open

Written on 26 December 2026, when the work moved from the MacBook to the cloud. It is what stood only in the notes of that computer. What the MRT station Bukit Bintang looks like in
real life stands in [../places/bukitbintang-mrt.md](../places/bukitbintang-mrt.md), the tools are in [scripts/rooms](../../scripts/rooms/README.md).

## Open at the MRT station Bukit Bintang

- **The owner says "still wrong".** The first answer, 26 December: Pintu D at Lot 10 in the street, built anew since then on the branch `main-q0kjph` by a session in the cloud. What
  else is wrong is not known yet. The newest state stands in [NEXT.md](../NEXT.md#who-does-what). Do not guess, and do not work on the same files as that session.
- **The arrow of the guide turned back while one walks: mended on 26 December 2026**, in two steps. The guide now stays at the point it shows (`keeps()` in `src/transit/guide.js`), and it
  leads around what stands less than 9 m before people at once, not only after they have walked against it (`blocked()`). Measured with `scripts/rooms/sway.mjs`, 480 swaying walks in
  and out through all five Pintu: turns back by more than 30 degrees 122 times after the first step, 9 times after the second. For that the arrow swings aside about once more in a walk.
  What is left: platform 2 from door 12 (4 times, up to 172 degrees), beside the escalators at Pintu C (2, up to 161), and platform 1 (3, up to 40).
- Not tried: phones, Safari, Firefox, Windows, and what the mirrors in the floor cost on a simple graphics chip.
- One cannot ride in the lift.

Seen in passing, nobody has it yet: the bridges of the monorail station Bukit Bintang have a few faces in one plane (25 to 33 m over the lower rails of the MRT), and in the first picture of
the game a half see-through tree stands before the Petronas Towers.

## Looking at a station from the console

- A station: `s = game.stations.list.find((x) => Object.values(x.st.codes).includes('KG18A'))`. `s.st` has the place (`x`, `z`), the direction of the platforms (`tx`, `tz`) and the heights of
  the rails (`ys`). `toWorld(st, u, v)` in `shared/station.js` turns places of the plan into places of the world.
- Down: `game.stations.need(s)`, `await game.travel.goDown(s, 0)`, then `game.travel.placeBelow(s, level)`, 0 is the lowest platform. Up again: `game.travel.room = null`,
  `game.travel.inside = 0`, `game.world.underground = false`. Without that the screen stays black at the next raised station.
- By hand, step by step: `game.still = true`, then `game.update(1 / 30)` and `game.render()`. A free camera besides needs `game.free = true`, and `game.trains.update(game.camera)` before
  drawing. While `still` is on, no new parts of the city are loaded.
- A train that stands with open doors: `game.network.clock = stop.arrive + 12 - line.offset + line.loop * 4`, with `stop` from `s.edges[level].stops`. It stands for about 35 s.
- Level: the field `level` in `localStorage['klang-valley-3d']`, then load the page again. Look at `game.stations.quality.plain` first: a page that was once set to "lowest" stays there.
- The same station without its own look, for "before": `s._own ??= s.own; s.own = null`, `game.stations.drop(s, 'inner')`, `game.stations.need(s)`.

## What only looks like a fault

- Bare ground, missing houses or a floating figure in the first 10 to 50 seconds after a jump: the city is still loading, longer without a graphics chip.
- A camera inside a drawn building sees no walls: they have only one side. Look from outside.
- A platform in the middle of two tracks has its stairs along `v` 0. A camera there stands in their walls: take `v` 3 or -3.
- Colours below a ceiling come out warmer than their number, a grey one looks beige. Judge them in a picture.
- Single bright dots that jump about in a mirror came from rays with a negative length: `max(…, 0.0)`.
- A check for faces in one plane can be wrong at corners. Look at the place before mending it.

## Measuring in photos and films

- Fit the camera from lines whose place is known, then read all other places on a known wall or floor. Two pictures from different places have to agree. The tool is in `scripts/rooms/camera`.
- Heights in the game are about 1.13 times the real ones in this station: the camera needs the room. With heights from the game a fit does not close.
- A sticker, a bag or a mirror image can fake a corner: take many lines and look at which one is off.
- For a colour read the same place in the photo and in the game, not the number in the code.
- Films show more than photos and are newer. Look at their age: the older ones show adverts on the glass doors and lit screens on the columns that are gone now.
- The fov in an address of Street View is from top to bottom, and the picture snaps to a spot nearby: read the true place from the address afterwards.
- Overpass has the inside of stations (`indoor=*`, `level=*`): good for the outline of a hall and for which way escalators run, but walls can be 3 to 7 m off.
- Always turn degrees into metres with `shared/geo.js`. Numbers typed by hand once moved a whole place by 5 m.

## What else the Mac had begun

All of it rests until this station is right, see [NEXT.md](../NEXT.md#who-does-what). Each branch has its own notes.

| Branch | What it is | Where to go on |
| --- | --- | --- |
| `place-maluri` | Maluri, both stations and the walk between them | `docs/handover/maluri.md` there |
| `place-dang-wangi` | Dang Wangi, Bukit Nanas and the way to KL Tower | `docs/handover/dangwangi.md` there. Clashes with `place-maluri` in `src/transit/passage.js` (keep both lines) and `tests/passages.test.js` (take the one of this branch) |
| `place-bandar-tasik-selatan` | Bandar Tasik Selatan with the bus terminal | `docs/handover/bandartasikselatan.md` there |
| `fix-street-lot10` | A lighter street before Lot 10, [issue 27](https://github.com/umunero/klang-valley-3d/issues/27) | The rest needs shared code: `docs/handover/bukitbintang-cut-street-meshes.patch` there, tried but not put in |
| `station-checks` | Checks for all 175 stations in a minute, [issue 48](https://github.com/umunero/klang-valley-3d/issues/48) | `scripts/stations/README.md` there. They know only the buildings of the map: look at every exit from the street, too |
