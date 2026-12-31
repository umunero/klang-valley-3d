# Stairs end beside the street (31 December 2026)

"End stairs at pavement", the owner said. The map joins all ways on the middle line of a street. So the stairs and ramps of many footbridges came down in its lanes, and the cars of the jams drove through them. Now they end beside the asphalt. The map
files are the same as before: it is done when a tile is unpacked. It builds on [stairs-at-roads.md](stairs-at-roads.md) and [low-rails.md](low-rails.md).

## What it brought

| Whole map | Before | Now |
| --- | ---: | ---: |
| Places where stairs, ramps or footbridges stand in the asphalt of a street, more than 60 cm high | 344 | **52** |
| the same in metres of these ways | 1,628 | 318 |
| of these places less than 300 m from a station | 75 | 10 |
| of them less than 3 km from the Petronas Towers | 39 | 11 |
| Places where they are lower than 4.85 m over a street, but higher than 3 m | 199 | 90 |
| Places where they stand in a lane of the jams | 41 | 17 |
| Street lamps that go through the floor of a footbridge or of stairs | 173 | 0 |
| Walks down to the ground and up again that arrive, at the 401 places that changed | 91 % | 94 % |

The first count, by the foot alone: 289 stairs and ramps came down in the asphalt, 57 of them less than 300 m from a station. Now it is 64 and 18, and of these 18 five stand on a square for walkers and four only touch the edge of the asphalt.

No way was lost, nobody falls at a new place, and no road for cars changed. The nearest places, with the metres from the station:

Taipan 25, Klang Jaya 27, Taman Midah 33 and 69, Puchong Perdana 41 and 62, Kinrara BK5 42, Serdang Raya Utara 43, Bandaraya 46 and 104, Kelana Jaya 53, Serdang Raya Selatan 53, Kajang 55 and 75, Bangsar 58 and 163, UiTM Shah Alam 60, Chan Sow Lin 61,
Sri Damansara Sentral 63, Phileo Damansara 83, Dang Wangi 91, Sri Damansara Timur 91, Putrajaya & Cyberjaya 93, Cheras 97.

## How it works

It is `leaveStreets()` in `src/world/feet.js`, the last step of `decode()` in `src/world/tile.js`. So what is drawn, what one bumps into and the guide all know the same. A way can be changed on trial and taken back: that is in `src/world/chains.js`, which
`stairs.js` uses, too. Of 574 feet in a street 483 were mended, each in one of these ways:

| | Feet | What happens |
| --- | ---: | --- |
| Back | 313 | The foot goes back along its way until it is out of the street, and if there is room the pavement stays free, too. The stairs begin there, or get a bit steeper |
| Aside | 144 | Stairs along a street move away from it, and the bridge gets longer or shorter. If something is in the way of that, only the foot moves, and the stairs turn a bit |
| Corner | 19 | If there is no room for all steps, they turn at a landing beside the street, and the last ones go along it |
| Up | 4 | The foot is beside the street, but the way was too low over it: now it is steeper |
| Stays up | 3 | A bridge that came down over a street and went up again at once stays up |

- **What is left of the way lies on the ground,** below the asphalt. One does not see it, but the guide still knows that one gets from there to the other side.
- **All that can be tried has a price,** and the cheapest that works is taken: steep stairs, a long way back, no room for the pavement and a turn cost something. Stairs that end where they ended before are cheaper.
- **What must not get worse:** the way must not come deeper into a house, a column or water, nor closer above or below another way or itself (`look()`, `sum()`, `fits()`, `clash()`). Nothing is steeper than `tests/ramps.test.js` allows.
- **All stairs that hang together move together,** with the footpath on the ground that leads to that side (`goAlong()`).
- **What stays where it is:** all at the border of a tile, because each tile is unpacked alone, at a raised road and at a station (`fixed()`).
- **Columns of footbridges that carry nothing are gone:** 22 on the map. To keep a road free the map data put them past the end of their bridge, and there they stood in the way: `clearColumns()` in `src/world/ends.js`.
- **No street lamp goes through a footbridge or stairs,** or stands right before their foot: `under()` in `src/world/roads.js`. 276 did. 210 of them stand 3 or 6 m further along the road now, and 66 are gone, because there was no room for them.
- **A crash barrier has a gap where a way on foot leads through it:** 609 on the map, 82 of them less than 300 m from a station, see `gaps()` in the same file. At Universiti the barrier would have stood right before the new foot. One can walk through it,
  it is only drawn, but it looked closed.
- **No stump of a rail stays between two openings at a foot.** Eight were left by the [low rails](low-rails.md), one of them in the middle of the stairs at Taipan.

The price: a tile takes 0.7 ms more to unpack, in the background, all 2,835 together 3.8 s instead of 1.8, and the slowest one 0.09 s instead of 0.06. To build the roads takes as long as before.

## When you change something

- **What one bumps into has to be counted at both sides and in the middle,** not in metres alone. Stairs that only touched a wall before could stand in it with half of their breadth, and a footbridge just above a raised road could go down through it.
- **Walk with the points of each version, too,** not only with those that both have in common. The first tool did that and missed both of these faults.
- After a change `npm run data:footways`: it writes `shared/footways.js` anew.
- **Looks from the street:** `node scripts/look-town.mjs scripts/views/stairs-in-streets-town.json`.

## What is left

- **Ten places less than 300 m from a station.** Pusat Bandar Damansara -5438.8, 1561.6: a knot of stairs beside a slip road. Abdullah Hukum -4219.3, 4376.8, Mutiara Damansara -11373.9, 174.1 and Plaza Rakyat -1174.5, 1334.3: there is a house beside the street.
  Pusat Bandar Puchong -10520.7, 13815.6: a raised road is just above. PWTC -2256.2, -979.9: another raised way. Pudu -1, 2385 and Asia Jaya -8007.2, 6072: the border of a tile. Taman Suntex 5561, 9336.5: a long ramp in the middle of a road that is 31 m wide.
  Abdullah Hukum -4146.5, 4579.8: only the edge of a footbridge, 2.6 m high.
- **42 places further away.** The longest is at Ampang Park, 388.6, -830.1, in the lanes of a jam.
- **53 paths and crossings lie 10 to 60 cm above the asphalt, like a slab,** 13 of them less than 300 m from a station. They are no stairs, and nothing was changed there.
- **90 places are still lower than 4.85 m over a street,** 26 of them less than 300 m from a station. A person gets through below, a bus would not.
- **How the real stairs stand is not known.** Where a real one is known it can be put right: tell where, best with a photo.

## Checked

- `tests/out-of-streets.test.js`: seven made-up places, drawn from both ends, where stairs or a ramp have to leave a street; a bridge that stays up; four places where nothing may change; 22 places near stations, down and up; all ways less than 300 m from
  any station; lamps, columns, crash barriers and a stump of a rail. With the code of before seven of the eight tests fail; the eighth looks at what may not change. All 3,187 tests pass, also together with Jalan Hang Lekir
  ([170](https://github.com/umunero/klang-valley-3d/pull/170)), which made the ground flat there.
- **Walks at all 401 places that changed.** 11,844 between points that both versions have: none that worked before stops now, and nobody falls at a new place. By the points of each version 94 % arrive, before 91 %.
- **The roads for cars:** all 573,550 pieces have the same place, height and number as before, so the jams drive as before. At the borders between tiles nobody falls at a new place.
- `npm run build`, and `npm run check:stations`: nothing new.
- **Pictures** of about 40 places before and after by day, six of them also by night and with `--level=lowest`.
- **Not checked:** a real phone, and how smooth it is.
