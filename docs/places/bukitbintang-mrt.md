# The MRT station Bukit Bintang (KG18A), below ground

Begun on 25 December 2026, after the owner said: "the mrt bukit bintang station inside all wrong". All three devices work on it, see
[issue 61](https://github.com/umunero/klang-valley-3d/issues/61). The street above it and the monorail are in
[bukitbintang.md](bukitbintang.md).

**Where it stands, 26 December 2026.** On the branch `bukitbintang-mrt` one walks through all of it in the game. Both platforms, the open shaft, the red wall, the escalators and the
stairs are built. In the hall stands a plain white stand-in (`src/stations/bukitbintang/standin.js`) until the real one is ready, and the lift is missing.

Every size stands once, in [src/stations/bukitbintang/plan.js](../../src/stations/bukitbintang/plan.js). This page says where the sizes
come from and what the station looks like.

Photos, films and map data were only looked at. Nothing of them is in the game or in the repository. All signs and adverts are painted by us.
Marks: **[H]** cross-section of the engineers, **[M]** map of the inside in OpenStreetMap, **[P]** measured in photos or a film, **[E]** an estimate.

## What was wrong

| | Until 25 December 2026 | Real life, and what we build |
| --- | --- | --- |
| Place | 43.5 m too far north-east | The middle of the platforms lies 43.5 m further south-west [M] |
| Side of the platforms | One on the left, one on the right of the tracks | Both on the same side (south-east), one exactly above the other [M, H] |
| Width of a platform | 5 m | About 10 m, from the glass doors to the red wall [P, M] |
| Heights | Lower rails 6 m too high, 7.5 m between the two tracks | 13.5 m between the two tracks, an empty floor in the middle [H] |
| Between the levels | Each floor a room of its own, a dark moment in between | One open space beside the red wall: from the lower platform one looks up to the hall |
| Hall | 70 × 16 m with corridors of 6 m | About 215 m long and 15 m wide, straight over the platforms [M, H] |
| Escalators | Two on every platform, all alike | Three from each platform up to the hall. None from platform to platform, there one takes the stairs [M, P] |
| Red wall | Like flat bricks, also in small pieces | One wall over all levels: long slanted folded plates, at 30° like the escalators [P] |
| Walls, floor, ceiling | Beige stone, the same slats everywhere | White shiny panels, light floor, black stone round the escalators, dark ceiling [P] |
| Doors to the trains | Grey half frames | Black glass from the floor to 2.2 m, green and grey signs above [P] |
| Signs | Yellow letters and arrows on the floor, black signs with yellow letters | Light grey signs in dark frames: "Keluar / *Way Out*", the second one orange [P] |
| Gates | Two short rows in the wrong places | Two rows across the whole hall: one at the Lot 10 end, one at the Low Yat end [M, P] |

One older wish of the owner stays: who comes up the escalator must see at once which way each Pintu is.

## Levels

Metres above the rails of the lower track. In the game these lie at 21.32 m above the sea.

| Level | Floor | From |
| --- | --- | --- |
| Street | 31 on average. Pintu A 33.2, C 31.0, D 29.4, E 29.5, F 30.6 | [H], the ground of the game |
| Hall, "concourse" | 21 | [H] |
| **Platform 1, to Kajang** | 14.55 (rails 13.5) | [H] |
| Middle floor, closed | 6.63. Only the stairs turn round there | [H] |
| **Platform 2, to Kwasa Damansara** | 1.05 (rails 0) | [H] |

## Plan

- Along the station: **south-west** = Pintu A and C, Low Yat, Sungei Wang, trains to Kwasa Damansara. **North-east** = Pintu D, E and F, Lot 10, Pavilion, trains to Kajang.
- Escalators, all in the 6 m beside the red wall, in three lanes. From each platform one single escalator goes up in the lane next to the
  people, and further on a pair (one up, one down) lies the other way round. So one arrives in the hall at two places, one more to each end.
- The stairs between the platforms are at the north-east end of the open shaft: two flights up to the middle floor, turn round, three flights up.
- The lift stands behind the red wall, north-east of the escalators.
- In the hall one row of white columns goes from end to end, one behind every second door of the trains (11.3 m).
- Between the two rows of gates one has paid. The round white counter is at the north-east gates, the office with a window at the south-west gates.
- Pintu B is not open.

## What it looks like

For the hall, from the film and from photos [P]:

- **Walls** white shiny panels, a black foot, a thin black joint near the top. The red wall comes up from below between the two openings.
- **Columns** white, 1.84 × 0.87 m, a wine-red stripe of 0.45 m on the narrow sides, a black foot of 0.2 m.
- **Ceiling** flat dark brown panels, a black beam over the columns, light in white strips across the hall every 5.5 m. Over the openings
  brown slats with round lamps.
- **Floor** light cream stone, black stone round the openings, a dark grey strip with grooves beside the columns.
- **Railings** of glass with steel posts. White plates stand in front of the heads of the escalators.
- **Gates** round steel bodies with wings of glass.
- **Signs** light grey in dark frames, with black letters, orange for the second language, and a green square with KG.
- Ticket machines stand at both ends, a shop at the Lot 10 end.

The shaft between the platforms: from the edge of the floor of platform 1 hang 2.9 m of white panels. Over the escalators the ceilings are
slanted and follow them down, with small round lamps. Two white beams go across at the height of the middle floor.

## The tracks

The station was moved by itself, without writing the whole map anew: `npm run data:stations` reads
[scripts/lib/settle.mjs](../../scripts/lib/settle.mjs) and changes only the tracks near the station and the station in
`public/data/transit.bin`. `npm run data:build` does the same at its end. The tracks are level and straight along the platforms. The steepest place before
and behind them is 3.2 %.

## On foot through the station

[src/transit/walks/bukitbintang.js](../../src/transit/walks/bukitbintang.js) is one way on foot through all rooms, made from `plan.js`. It knows
which room somebody is in, how high the camera may go there, and leads from every Pintu through the gates to the right escalator and back.
Only between the hall and the street the picture goes dark for a moment.

`tests/bukitbintang-walk.test.js` walks all of it: every Pintu to both platforms and out again, from platform to platform, and from 5 places in every
room to everywhere. It walks through the rooms as they are really built. From the street to the train takes 36 to 100 seconds of walking, by Pintu.

## Where people bump their heads

The ceiling of platform 1 would be too low over the escalators at three edges of the openings (1.4 m over the steps). `OVER` in `plan.js` says how high a
slanted ceiling has to be there: 2.65 m over the steps.

## Not sure

- The office at the south-west gates: its place is right, its size is an estimate [E].
- Ceilings are 3.4 and 3.5 m high, in real life about 3.1 m: the camera behind the player needs the room.
- The edge of the platforms stands 0.35 m closer to the train than the real glass.
- Which shops are open in the hall changes. We paint shops of our own.

## Sources

| Short | What |
| --- | --- |
| H | Cross-section of the station in [SEAGS & AGSSEA Journal, Vol. 47 No. 4, December 2016](https://ph01.tci-thaijo.org/index.php/SEAGS_AGSSEA_Journal/article/download/259173/173278/984742), figure 5A: street 49.50, hall 39.50, upper rails 32.00, middle floor 25.13, lower rails 18.50; the box is 150 × 23 × 33.5 m |
| M | OpenStreetMap, © OpenStreetMap contributors: the map of the inside, looked at on 25 December 2026 |
| P | Photos of Wikimedia Commons, measured by the lines that run together in them |
| P | Films of the channel [Jalan Jalan MRT](https://www.youtube.com/@jalanjalanmrt): [the walk the owner chose](https://www.youtube.com/watch?v=uB41XuiGTuo), [platform 1 to Pintu A](https://www.youtube.com/watch?v=SmSBLLaBLz0), [all Pintu](https://www.youtube.com/watch?v=xOrrJWXHXt0) |

Three ways of measuring (the engineers, the map, photos) agree to about 0.6 m.
