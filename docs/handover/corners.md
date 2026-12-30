# Nobody falls off the corners of footbridges any more (29 December 2026)

Where raised stairs met a footbridge at a bend, the stairs ended square and the path too. On the outside of the bend there was then neither floor nor rail: who walked straight on fell off. And at four places beside
the doors of raised stations there was a slit of 30 cm. Who pressed into the corner there fell 6 to 8 m. Both are closed now, the corners in the whole city. The map files are the same as before: it is done when a tile
is built.

It is [pull request 151](https://github.com/umunero/klang-valley-3d/pull/151), joined with the newest `main` as [154](https://github.com/umunero/klang-valley-3d/pull/154), in `main` and online since 30 December 2026, 12:44. It builds on the ends of raised ways: [ends.md](ends.md). What is left stands [there](ends.md#what-is-left), too.

## What it brought

The avatar's own walk went to all 4,476 places of the map where raised footpaths and stairs meet. It came from every way, from 0.4 m and from 1.7 m before the corner, and pressed in 24 directions.

| Places where one falls | Before | Now |
| --- | ---: | ---: |
| walking, more than 1.6 m | 1,407 | **10** |
| walking, more than 3 m | 1,307 | **9** |
| at full speed, more than 1.6 m | 1,490 | **12** |
| at full speed, more than 3 m | 1,377 | **9** |

All ten are known. Six are closed by what a station builds, that was not loaded for this count: Lembah Subang, Glenmarie, Maharajalela, and three at Bukit Bintang. Three lie inside houses that nobody gets into. At one the rail of
a raised road for cars was open; it is closed since then, see [road-rails.md](road-rails.md). The two more at full speed are no falls off the bridge: there one jumps up to 2 m on to the next flight of the same stairs, close around a tight turn (-28885, 13695 and -1315, -1493).

The 765 corners that were counted before (487 open, 125 deeper than 3 m) are only those at the top of stairs, and there somebody only walked straight on.

Walking out over both sides of all raised footpaths and stairs, 100 km with a try every 80 cm: one fell more than 2.2 m at 489 places, now at 16. None of these is a real fall, each was looked at: they lie inside houses, a
station closes them, or the program itself began in a wall.

Where raised footpaths and stairs come on to a raised road for cars, or close beside one: one fell at 159 such junctions, now at 22. At one of them, Titiwangsa, the station stands there. The other 21 are gaps in the rails of the
roads, not of the footpaths. They are closed since 30 December 2026: [road-rails.md](road-rails.md).

At the 15 doors that lead from a footbridge into a raised hall nobody falls any more, pressing from both sides.

The price, in 144 tiles within 6 km: 1 % more triangles for the streets of a tile that is near by, 0.4 % on weak devices, and none for those further away. A tile takes about 4 ms longer, of about 170 ms, in the background.

## How it works

**The corners,** in `src/world/roads.js`:

- **Raised stairs turn like paths.** `joints()` lets both ways end in the same slanted line. On the ground, steps and zebra stripes still end square. The mark `slanted`, that
  some stairs had for it, is gone.
- **A turn of more than 112 degrees** is too sharp for such a line. There both end square, and `slice()` puts a round landing around the outside, with a rail around it.
- **Where three ways meet,** the two with the widest gap between them go on as each other. The others end square between them.
- **On a short flight between two bends** the insides of both corners can cross. `cutCorners()` puts a post where they do, `newel()` leads the rail around it, and `arm()` goes on from there to the next rail. Without it one
  got below the upper flight, or jumped on to the lower one.
- **Another way that only lies beside the end** closes only a part of the breadth. Across the rest stands a rail: the mark `part` from `src/world/ends.js`, `partly()` in `raise()`. The same where the next path is narrower.
- **A rail is open only where another floor goes on right at the edge,** see `gate()` and `floorAt()`. Before, it was enough that a way was close. If the other floor is more than a step higher, there is a low rail up to it.
- **The underside** goes around the same place as the steps, or it would come up through them at the inside of a corner.

**The doors:**

- `hallInside()` in `src/transit/stations.js` puts a little floor and a wall outside of every door to a footbridge. They reach as far as the bridge stands off the hall now, and a plate of steel closes the slit that one sees. It knows
  that from `links` in `shared/stations.js` (`offOf()`), so no station has to tell it.
- At Abdullah Hukum and Hang Tuah the bridge comes to the door at a slant, by 10 and 8 degrees. Its sides begin at the wall of the hall now, before, one of them stood off: `begin` in `coveredLinks()`, `from` in
  `hangtuah/link.js`.
- At Bukit Bintang two short rails close the west end of the wide bridge, on both sides of the way on to the hall of the KL Monorail (`GAPS` in `bukitbintang/bridges.js`). At Lot 10 only something to bump into was missing.

**The walk,** in `src/life/player.js` and `src/world/solids.js`. Three small rules, for all places:

- Who walks off an edge on to a lower flight of the same bridge is held by its rail as well. At full speed people flew over it.
- Nobody slips through below a step that is too high for the feet.
- Two walls that are closer to each other than the body is wide do not push somebody through one of them. Only who came down from above between them, as after a jump on to a ticket gate, gets out through one, and only to where the floor goes on:
  `caught` in `walk()`, `tight()` and `level()` in `solids.js`. The leader added that, see [below](#joined-and-tested-on-30-december-2026).

## When you change something

- **Every face is seen from one side only.** Where a rail or the floor ends, one looks into it, if nothing closes the end: `seam()` for two that go on as each other, `stump()` for one alone, `cap()` for the floor.
- **Bright dots** along an edge come from light behind it: every pixel looks at several points. They show where two faces have the same edge but not the same points on it, and where the lower edge of a rail in the sun lies
  exactly in the plane of the underside beside it. So give both the same points, or let one go on a hair further: 4 mm in `edge()`, 5 mm in `past()`.
- **`open`** says how the edge is at a place: 0 a rail, 1 and 2 an opening, 3 a low rail below another floor, 4 and 5 nothing is drawn. With 5 there is a wall that holds only those up there: somebody walks on a flight below it.
- **A new footbridge of a station** at a slant needs nothing by hand at the door, if it is one of `links`.
- **For walking in a test** take `tests/press.js`: it has the real walk, with speed. A made-up city needs its shores there, or the traveller is held at every high edge.

## Checked

- `tests/corners.test.js`: ten corners of the city and all others in their tiles, walking and at full speed; made-up corners at all angles, two bends behind each other, three ways; the rail and the underside, near by and on weak
  devices; and that nobody looks into the end of a rail. With the code of before, all of its first ten tests fail. `tests/bridge-doors.test.js` presses at the doors and walks through them.
- `tests/open-ends.test.js` knows `part` now, and counts a way that only leads to an end no longer as one that goes on there. So 14 more ends of the map were found and closed.
- One gets around the corners as before. The program did not get through at 317 of 8,440 ways around a corner, before at 351: houses and other ways of the map stand there.
- All 3,014 tests, the build, and `npm run check:stations` over all 175 stations: nothing new. The same once more on 30 December 2026 with the newest `main`, that is with
  [147](https://github.com/umunero/klang-valley-3d/pull/147) and [148](https://github.com/umunero/klang-valley-3d/pull/148): 3,017 tests, and the station check reads the map with the heights of the land now.
- With the legs of 148 he walked and ran down and up the raised stairs within 4 km, three starts each: 2,980 times, and he never fell. For more than half a second his hips were where they cannot be in 14 of them, in `main` in 30 of 2,982. He got stuck
  223 times, before 237, and nowhere new: houses and other ways of the map stand there. At three stairs he gets through now where he did not before.
- 45 views before and after, by day, by night and as weak devices see them: `node scripts/look-town.mjs scripts/views/corners-town.json --out=check-results/corners.jpg`, with `--hour=23` or `--level=lowest`. And 304 small views
  of the corners close to stations.
- **Not checked:** a real phone, and how smooth it is. There is no graphics chip in the cloud.

## Joined and tested on 30 December 2026

"Join 151", the owner said. The leader brought it together with the newest `main`, that is with [147](https://github.com/umunero/klang-valley-3d/pull/147) to [150](https://github.com/umunero/klang-valley-3d/pull/150),
[152](https://github.com/umunero/klang-valley-3d/pull/152) and [153](https://github.com/umunero/klang-valley-3d/pull/153). 152 changed the same file of the streets. Three places clashed, and at each both sides stayed.

**One thing was wrong.** The new rule that nobody is pushed through a wall also held everybody who came down from above between two walls that are too close to each other: on a ticket gate, a bench, a low wall. They could not walk away any more,
only jump. The avatar was let down on every low wall of all 175 stations, 57,000 places, and tried to walk away in twelve directions:

| | `main` | 151 alone | joined |
| --- | ---: | ---: | ---: |
| Places where he does not get away by walking | 549 | 4,314 | **549** |

The 549 are the same ones as before, nearly all of them between rows of narrow boxes 90 cm high. One more jump helps there.

**Walks at random,** with the real walk, the same starts and the same random numbers for both:

| | `main` | joined |
| --- | ---: | ---: |
| On footbridges and raised stairs of the whole map, 5,599 walks of 12 s, walking and running without jumps: he goes off one and falls more than 1.6 m | 635 | **2** |
| In all stations, 5,600 walks of 20 s, now and then with a jump, which can lead over a rail: he comes down more than 1.35 m | 1,108 | 1,069 |
| he gets through a wall | 236 | 110 |
| he is stuck for good | 0 | 0 |

The two that are left were there before: a gap in the rail of a motorway, closed since then ([road-rails.md](road-rails.md)), and the roof over the stairs of the station Sultan Ismail, see [what is left](ends.md#what-is-left). At seven more places he only goes down the high first step of stairs,
which stands there, too.

**Also checked:** all 3,063 tests, the build, all 175 stations: nothing new. 45 views before and after, by day, by night and as weak devices see them. All five Pintu of the MRT station Bukit Bintang down and up, walking on "medium"
and running on "lowest": he always arrives, never dark, never stuck. All eleven rows of stripes of the new crossing there, both ways: he always arrives. Six real stairs at stations with the picture of the city: no fall.
In the street before Lot 10 there is 0.1 % more to draw, on "medium" and on "lowest". In the online page, after the merge: 18 times against the corner at 591, -292, walking and running, no fall; out of a ticket gate at Hang Tuah he walks at once;
no errors.

**Seen, and left as it is:** on weak devices a slit of 3 cm in the rail at the very sharp turn at -28885, 13695, and at Hang Tuah a small notch at the foot of the pillar beside the door, where the bridge lies 15 cm higher than the hall.
