# No raised road and no footbridge ends in the open any more (29 December 2026)

Some raised roads and footbridges of the map stop above the ground, and nothing goes on there: the bridge was drawn only as far as somebody knew it, or the way behind it is missing. In the city they stopped in the
air. No wall and no rail stood across, so the traveller walked off them, and from the side one looked into the road. Now every such end is closed, in the whole city. The map files are the same as before: it is done when
a tile is unpacked.

It came with [pull request 142](https://github.com/umunero/klang-valley-3d/pull/142), joined with the newest `main` in [147](https://github.com/umunero/klang-valley-3d/pull/147), and builds on the sides of ramps and footbridges: [ramps.md](ramps.md).

## What it brought

The whole map has 627 ends that are more than 15 cm above the ground and where the map knows no other way that goes on. The 18 are those that were counted before, within 3 km of the centre, away from stations and houses.

| What is there now | Whole map | Of the 18 |
| --- | ---: | ---: |
| A rail across the end, and below a low one a wall | 200 | 10 |
| The way comes down to the ground | 140 | 6 |
| It goes on to the wall of a house, up to 4 m further | 59 | 0 |
| A crossing ends at the rail of the raised road that it leads over | 8 | 1 |
| Mended by hand in `shared/links.js`: 2 m of stairs to nowhere are gone, and a bridge at Bandaraya reaches the platform with its whole width | 2 | 0 |
| The wall of a house or what is built at a station closes it, as before | 218 | 1 |

A program with the avatar's own code went to these ends, all over the map. Not counted are those that a station closes: there the avatar was tried in the running city, see [Checked](#checked).

| | Before | Now |
| --- | ---: | ---: |
| They go straight on or slanting, walking and at full speed: they fall off so many of 607 ends | 228 | **0** |
| They press against the rails in 24 directions, from up to 3 m before the end: they fall to the ground at so many of 611 ends | 239 | **23** |

None of these 23 is at the end itself, and each was looked at: 13 are older corners and joints further up on the same way, 6 are beside a street or another ramp, where every rail of the map is open low down, 1 is the sharp
turn below, and at 3 the program itself began in a wall or outside of the rail.

The price, in 144 tiles within 6 km: 0.03 % more triangles near by, and nearly none further away. To unpack a tile takes about half a millisecond longer, of about 170 ms for the whole tile, in the background.

## How it works

- **`closeEnds()` in `src/world/ends.js`** looks for the ends as soon as a tile is unpacked, at the end of `decode()` in `src/world/tile.js`. So the picture, what one bumps into and the guide all know the same.
- **What counts as open:** an end that is not at a junction, not at the border of the tile (there it goes on in the next one), and has no other way at its height, up to 60 cm beside it. Not what is drawn or made by hand for a
  station: `steel`, `made` and `meets`.
- **What the map calls no bridge lies on the ground where it ends.** It was only too short to come down as gently as other ways do. Now it is steeper, up to what `tests/ramps.test.js` allows, and up to 1.5 m longer
  (`MORE`). A short footpath becomes stairs, and still turns like a path where it leaves the footbridge at its top: `slanted`, see `joints()` in `src/world/roads.js`. Its columns get shorter, or go (`lower()`).
- **A low bridge over a ditch,** 50 cm high for people and 90 cm for cars, comes down on its last metres. Not above the water: there it is a pier and gets a rail.
- **A house** counts with its real height, `standOf()` in `src/world/buildings.js`. On a hillside its roof can lie below the footbridge, though it is higher above its own ground. Some houses hang over the ground, and
  nobody bumps into those (`holdsBack()`). One sees their wall at the end, but walked through it. There the end stops people without a rail: `stop`. So it is at a covered footbridge that the map has as a house.
- **All others get a rail:** `shut()` in `src/world/roads.js`, inside of `raise()`. It is the rail of the sides that goes round the end. Where the way is solid it goes down to the ground. On weak devices
  it stands 2 cm further out than the floor, as at the sides, see [ramps.md](ramps.md).
- **The marks** of a way are `shut` (a rail), `stop` and `bare` (a street gets no pavement on its last half metre). Each is 1 for its first point, 2 for its last one, 3 for both.
- **The guide** goes round a low end that is closed: `outline()` in `src/world/ways.js`.

## When you change something

- **A new bridge or door of a station that a way of the map leads to:** that end needs a place in `MEETS` in `shared/links.js`, or a rail stands across it. The tests only know what is on the map, not what the file of a
  station builds, so walk there in the running city: something has to stand or go on right at the end, not only beside it. Links in `shared/stations.js` and ends in `ENDS` that lead `to` something have their mark already.
- `closeEnds()` never adds or takes away a way: the streets of the jams are known by their number, see `src/roads/pieces.js`. A short piece that leads nowhere goes with an entry in `ENDS`, that is for footpaths only.
- The limits for steepness belong together with `tests/ramps.test.js` and with `joined()` in `src/world/roads.js`: steeper stairs find the rail of the footbridge closed at their top.
- After `npm run data:build` the test goes over the new map. It says which end is open, with its place.

## What is left

- **Why each of them stops there nobody looked up.** A rail only says that the map knows no more. Where a photo shows stairs, build them: near a station with `ENDS` in `shared/links.js`.
- **The Blue Mosque in Shah Alam,** -21201, 8497: a footbridge stops 87 cm before the terrace and 1.1 m above it, and the terrace has no opening there. Now a rail stands there. How one really gets in there is not
  known, it needs a photo.
- **Short pieces stay,** as small bays with a rail: two side roads of a raised street at -1320, 1748, and 32 at a group of huts in the water at 15450, 11780. The map calls the walkway there a bridge, so it stands 5.8 m high, about
  2 m above the roofs of the huts. How high it really is is not known.
- **Slits beside four doors of stations.** The rail one sees reaches the door, but what one bumps into ends 30 cm before it. Who presses into the corner beside the ticket machine falls 6 to 8 m: Abdullah Hukum
  (-4285, 4316), Hang Tuah (-613, 1912) and the KL Monorail station Bukit Bintang (3, 1323 and 15, 1306). That is older, and those stations are approved, so it was not touched here.
- **The corner at the top of raised stairs is open** on its outside, where the footbridge turns away: the stairs end square, the path too, and between the two there is neither floor nor rail. In the whole map one gets off
  there at 487 of 765 such corners, and at 125 one falls more than 3 m, for example at 591, -292; -1016, 181 and -1689, -283. That is older. The paths that became stairs here do not have it (`slanted`). Tried in a copy: with
  `!e.lift` in place of `!e.slanted` in `joints()` that counts for all raised stairs, and 36 are left. It was not done here, because it touches stairs at stations that are approved.
- **At a very sharp turn of raised stairs** one can get along the inside corner below the upper flight and fall, so at -28885, 13695. In the map as it was that happens at 15 of 47 such turns.
- **Beside a street or another ramp the rail is open** where a way is lower than 1.6 m, as at every ramp of the map, see `gate()`. At -5648, -3150 that is a notch of 70 cm.
- **The first step at the top of stairs** can be high, as at all stairs of the map: they lead to the middle of a footbridge, and at its edge they are still up to 1 m lower. One gets up and down there.
- **Who jumps gets over a rail,** at the ends as at the sides of every raised way. Only above the water nobody does, see `walk()` in `src/life/player.js`.
- **Stairs that go through a roof:** at -9976, 8107 stairs of the map lead through the roof of a covered way. That is older, now they only reach the ground.
- **At -67, 1651 the front of Berjaya Times Square closes the end,** so no rail stands there. The mall comes with the file of the station Imbi. If that does not arrive, the mall is missing and the end is open.
- **Feet that one cannot reach,** because a house or another way of the map stands there: a slip road at 3046, -2810, a ramp at -18062, 8608 and stairs at -12559, 9272. They were so before.

## Checked

- `tests/open-ends.test.js` guards it. It goes over the whole map: no way ends open in the air, and no rail stands across one that goes on. In the city it looks at the 18 places and at all rails in twelve tiles, from outside, from on
  the way, and walking. With made-up ways it tries every case: ways down, water, houses, hillsides, crossings, junctions, the border of a tile, columns, far away, weak devices and the guide. `tests/ends.test.js` now also looks
  whether a footbridge reaches a platform with its whole width. 40 times the code was broken on purpose: a test noticed each.
- The whole map before and after: every end changed as planned, and no other.
- The avatar in the running city, at the 34 ends that a station closes, pressing in 24 directions. So two places were found that were open, at Maluri and at Bandaraya. They are closed now.
- The avatar gets up and down all ways that come down now, but the three above.
- `npm run check:stations` over all 175 stations shows nothing new.
- Pictures of the 18 places before and after, and of 54 views by day, by night and as weak devices see them: `node scripts/look-town.mjs scripts/views/ends-town.json --out=check-results/ends.jpg`, with `--hour=23` or
  `--level=lowest`. The eyes of a view have to be on the ground or on a bridge: in the air he falls 3 m before the picture is taken.
- **Once more after it was joined with the newest `main`** (30 December 2026, by the leader), with the new walk of the avatar and the houses of [146](wrong-shops.md): all 2,997 tests, the station check with nothing new, six stairs of stations up and down.
  He walked and ran, straight on and slanted, to the end in the 28 views of the list that look along a way: before he fell off in 134 of 168 tries, now in none. He also gets up again on the nine ways that come down there. At Bukit Bintang
  14 triangles more, to unpack a tile takes at most 0.3 ms more. `check:stations` reads the map with the heights of the land now, as the city does.
- **Both joins in one** (30 December 2026, [148](https://github.com/umunero/klang-valley-3d/pull/148)), that of 142 itself and that of 147, together with [the mended walk on raised stairs](avatar.md#his-walk-29-december-2026): all 3,000 tests pass, the build works, and the station check shows nothing new.
- **Not checked:** a real phone, and how smooth it is. There is no graphics chip in the cloud.
