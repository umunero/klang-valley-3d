# The MRT station Bukit Bintang (KG18A), below ground

Begun on 25 December 2026, after the owner said: "the mrt bukit bintang station inside all wrong". All three devices work on it, see
[issue 61](https://github.com/umunero/klang-valley-3d/issues/61). The street above it and the monorail are in
[bukitbintang.md](bukitbintang.md).

**Where it stands, 26 December 2026.** On the branch `bukitbintang-mrt` one walks through all of it in the game. Both platforms, the open shaft, the red wall, the escalators and both
stairs are built, the hall with its gates, desks, signs and ways up too. The lift has its doors on all three levels, but one cannot ride in it.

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
| Gates | Two short rows in the wrong places | One row at the Lot 10 end, one at the Low Yat end, and one more wide lane alone before the desk there. Railings close the rest of the hall [P] |
| Ways down | Escalators only | A stair right behind the gates at the Lot 10 end leads down to platform 1, too [P] |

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
- One more stair begins right behind the north-east gates and leads to the end of platform 1: down to the south-east, round to the north-east,
  round again, and out beside the wall of the platform. For Lot 10 and Pavilion it is the shortest way.
- The lift stands back in a niche of the wall, north-east of the escalators, right before the red wall begins. On platform 2 a slanted white wall with doors
  for the staff leads to it [P].
- In the hall one row of white columns goes from end to end. Over the platforms there is one behind every second door of the trains (11.3 m), beyond
  them they stand closer together. Two stand beside the row, before Pintu C.
- Between the two rows of gates one has paid. At both of them stands a round white desk with its back at a wall.
- Pintu B is not open.

## What it looks like

For the hall, from the film and from photos [P]:

- **Walls** white shiny panels, a black foot, a thin black joint 2.5 m up. The long wall is smooth and nearly empty. The red wall comes up from below between the two openings.
- **Columns** white, 1.84 × 0.87 m, a wine-red stripe of 0.45 m on the narrow sides, a black foot of 0.2 m.
- **Ceiling** flat dark brown panels, a black beam over the columns, three white lines of light between two columns, one every 3.77 m, and a dark
  flat strip of 1.3 m along the long wall. Over the openings brown slats with round lamps.
- **Floor** light cream stone, black stone round the openings, a dark grey strip with grooves beside the columns.
- **Railings** of glass with steel posts. White plates stand in front of the heads of the escalators.
- **Gates** round steel bodies with wings of glass.
- **Signs** light grey in dark frames, with black letters, orange for the second language, and a green square with KG.
- Ticket machines stand at both ends in bays of steel, with the fares on the side of their block. Behind those at the Lot 10 end a shop with donuts
  closes the whole bay: its shining letters light the floor and the ceiling before it.
- **Outside the gates towards Pavilion** the floor is grey stone where every tile is a little different, and the long walls are empty and white: two
  maps side by side, a pair of doors, then nothing up to the kiosk.

The shaft between the platforms: from the edge of the floor of platform 1 hang 2.9 m of white panels. Over the escalators the ceilings are
slanted and follow them down, with small round lamps. Two white beams go across at the height of the middle floor.

## The two platforms

Files in `src/stations/bukitbintang/`: `platforms.js` (doors, columns, floor, ceilings, walls), `doors.js` (the leaves that move), `redwall.js`,
`shaft.js` (the open middle, railings, the edges of the openings), `things.js` (benches, posts, displays, hanging signs), `ends.js` (the white walls behind the platforms and at their ends, the niche with the lift),
`under.js` (the steel of the escalators and the closed spaces below them), `signs.js` (all pictures), `kit.js`
(sizes that these files share), `mirror.js` (the surface that mirrors, only on strong devices), `room.js` (puts them together).

How the photos were measured: the columns stand every 11.3 m and the doors every 5.65 m. With one length known, and with the lines that run
together in the picture, one can work out where the camera stood and how it looked. Then every other place in the photo can be measured. The studio page
`dev/rooms.html` (with `npm run dev`) shows the platforms from any place in two seconds, so the picture can be laid beside the photo.

Metres. "From the glass" is the distance from the platform doors into the room, "up" the height over the floor. [P] if nothing else is said.

| What | Size |
| --- | --- |
| Platform | 92.8 m long, 9.85 m from the glass to the red wall |
| Doors | Black glass 2.21 high. Over each door a sign of 1.96 × 0.4 (green above, grey below) and a small white lamp, then pale metal up to 3.12 |
| Between two doors | A column behind every second door. In between by turns an advert of 3.38 × 2.07 on the glass, or only dark glass |
| Columns | White, 1.84 × 0.87, a red stripe of 0.12 on the narrow sides, a black joint 2.19 up, a black foot of 0.2. On the front a screen of 0.97 × 1.69 in a black case, on one column of each platform a yellow telephone for help |
| Floor | Pale granite in tiles of 0.6. A dark strip with grooves 0.3 wide, its middle 2.32 from the glass. Before every door a black polished field with a white arrow. Around the escalators black polished stone in tiles of 1.2 × 0.6 |
| Ceiling along the doors | Smooth, 3.12 up, 2.44 deep, with two lines of light: a thin one at 0.36 and one of 0.2 at 1.5 from the glass |
| Ceiling behind it | Slats across the platform, one every 0.353, 0.075 wide, in two fields half a step apart. Round lamps in white tubes every 5.65 in two rows, black grilles for the air |
| Smooth panels with dark slots instead of slats | On the lower platform at the north-east end and beside the open shaft |
| Red wall | One pattern from the hall down to platform 2: rows of 0.2855, cells of 1.239, slanted 30° like the escalators. Eight cells repeat: a dark sheet of glass (2 cells, 1 row), a red plate (2 cells, 2 rows), a lighter one (1 cell, 2 rows). The plates are folded and stand out up to 0.09 |
| End walls and the wall beside the lift | White metal panels, a black foot, a black joint 2.2 up. In the end walls a cream escape door, a hose for the fire brigade, a telephone, black glass beside the platform doors |
| Open shaft (platform 2) | 34.6 long. Over the doors white panels up to 4.2, a black gap, dark steel up to 11.65. Two white beams, 4.45 up, 1.6 high. Glass against smoke hangs down to 2.4 along the shaft and across the platform |
| Benches | Steel sheet between two black sides, 0.95 to 2.4 long, 0.45 high |

Colours were set so that the picture in the game has the mean colour of the photo at the same place (columns, stone, metal, red wall): they agree to about a tenth.

**Signs.** They say only what is true in the game: the end of the line, the number of the platform, the stations that still come and where one can change, the next three
trains. Arrows point to an escalator or stairs ahead, or to the doors at the side; a test checks each one. The adverts are ours, without brands. Where a photo does
not show the words of a sign, we chose them.

**Strong devices** (`medium`, `high`): black stone, glass, steel and the red plates mirror the room. The program for the graphics chip works out what a mirrored
ray meets in a simple picture of the platforms. It does not know people, trains, benches and escalators. On a MacBook with an Apple chip and 2880 × 1800 dots it takes
about 1 of 13 ms. **Weak devices** get the same rooms with a quarter of the triangles and without the mirror.

`tests/bukitbintang-platforms.test.js` looks from 60 places on both platforms into 76 directions each: no hole and no wall from behind. It also checks the signs, the
railings, the red wall and the weak version.

## The hall

[concourse.js](../../src/stations/bukitbintang/concourse.js) says what stands where, the blocks it is made of are in [src/stations/hall/](../../src/stations/hall/README.md). Where things
stand was read from three films, second by second, and set against the map of the inside [M]. Places are `u` (to the south-west) and `v` (to the tracks), in metres from the middle of the platforms.

| What | Where | From |
| --- | --- | --- |
| Outline | 48 corners, some walls are slanted | [M] |
| Two openings to the platforms | `u` -17.3 to -6.6 and 8.4 to 19.5, from the red wall to `v` -5.5 | [M, P] |
| White wall with the toilets between them, 0.5 m before the red one | `u` -6.5 to 8.3 | [P], seen at 0:31 of the walk |
| Nine columns in a row, two beside it | every 11.3 m from `u` -33.9 to 33.9 along `v` -2.2, then -48.2 and -56.4. Beside the row 46.9, -3.9 and 47, -13.1 | [P] |
| Gates at the Lot 10 end | `u` -41, `v` -5.6 to 2.9, a wide lane at each end | [P] |
| Gates at the Low Yat end | `u` 32.2, `v` -8.7 to -3.1, the lane at the south-east end is wide. One more wide lane at `u` 27.4, `v` -1 | [P] |
| Round desks | `u` -45.3 at the wall beside the stair, `u` 30.3 at the long wall, 3.2 m from the middle to the edge | [P] |
| Stair to platform 1 | 39 steps of 0.165 m in three flights with two landings. One steps in at `u` -36.8, `v` -8.4 and comes out at `u` -38.7, `v` -9.4 | [P], the landings [E] |
| Ticket machines | 5 in a white block at `u` -66, 4 in the wall at `u` 51. Beside those a lift to the street, only its door | [P], their number [E] |
| Donut shop, kiosks, vending machines, lockers | The shop in the bay behind the ticket machines, `u` -65.7 to -57.9. The others along the long wall | [P], all names and goods are ours |
| Signs | 17 hanging ones. Each arrow is checked against the way the guide really leads. At the head of every escalator the letters of all five Pintu stand on one sign | [P], some places [E] |
| Pintu A, D, F | An escalator up beside stairs. Down one walks | [M, P] |
| Pintu E | Only stairs | [M] |
| Pintu C | Two escalators, no stairs. From inside the gates one looks at them through glass | [M, P] |

**Simplified:** the lanes between the gates are wider than in real life (0.87 m instead of about 0.6), so there are fewer of them. The ways up are one straight flight. In real life some of them turn, and the lifts to the street are missing. The glass against smoke stands at two places only. There
are no moving pictures on the screens. The adverts and the shops are our own.

**Strong devices** mirror the hall in its floor, its white walls and its columns ([hallmirror.js](../../src/stations/bukitbintang/hallmirror.js)). In the film the black stone is matt: a white wall hardly
shows in it, but the lamps do, as long streaks. The white panels are glossy and none is quite flat, so the lines of light in them are wavy. On an RTX 4060 and 1920 × 1080 dots the whole
new surface takes at most 0.7 of 2.7 ms, the mirror alone 0.2 ms. Weak devices keep the usual surface.

**How long the program of the mirrors takes to be made.** It is made in the background when somebody comes near, and until then the usual surface is there. On Windows this
took 45 seconds for a while, and nobody saw it on the Mac: Windows writes out a function anew at every place that calls it, and a loop once for every round. So the room and the hall are each looked into at one place only
(`seenFrom` in [mirror.js](../../src/stations/bukitbintang/mirror.js)), and the lights of the shops are counted in a loop whose length is a uniform. Now it takes about 13 seconds on a Surface Pro 7+.

**In the game:** 2 m over the hall the picture goes dark for a moment and the street begins. What is above that is only there to be looked at.

`tests/concourse.test.js` rides on every escalator, walks to every Pintu through the gates and tries to get past them, checks all arrows, the strips in the floor and the names of the boards.
`tests/hallmirror.test.js` looks that nobody sees a mirroring surface from behind and that weak devices do not get it.

## The tracks

The station was moved by itself, without writing the whole map anew: `npm run data:stations` reads
[scripts/lib/settle.mjs](../../scripts/lib/settle.mjs) and changes only the tracks near the station and the station in
`public/data/transit.bin`. `npm run data:build` does the same at its end. The tracks are level and straight along the platforms. The steepest place before
and behind them is 3.2 %.

## On foot through the station

[src/transit/walks/bukitbintang.js](../../src/transit/walks/bukitbintang.js) is one way on foot through all rooms, made from `plan.js`. It knows
which room somebody is in, how high the camera may go there, and leads from every Pintu through the gates to the nearest escalator or stair and back.
Only between the hall and the street the picture goes dark for a moment.

`tests/bukitbintang-walk.test.js` walks all of it: every Pintu to both platforms and out again, from platform to platform, and from 5 places in every
room to everywhere. It walks through the rooms as they are really built. From the foot of a Pintu the guide counts
57 to 88 seconds to platform 1 and 107 to 139 to platform 2.

## Where people bump their heads

The ceiling of platform 1 would be too low over the escalators at three edges of the openings (1.4 m over the steps). `OVER` in `plan.js` says how high a
slanted ceiling has to be there: 2.65 m over the steps.

## Not sure

- The stair behind the gates: both ends and the walls beside it are measured, how high the two landings lie is an estimate [E]. No film shows them.
- Ceilings are 3.4 and 3.5 m high. In real life it is about 3.1 m over the platforms and 3.3 m in the hall: the camera behind the player needs the room.
- The edge of the platforms stands 0.35 m closer to the train than the real glass.
- Which shops are open in the hall changes. We paint shops of our own.

## Sources

| Short | What |
| --- | --- |
| H | Cross-section of the station in [SEAGS & AGSSEA Journal, Vol. 47 No. 4, December 2016](https://ph01.tci-thaijo.org/index.php/SEAGS_AGSSEA_Journal/article/download/259173/173278/984742), figure 5A: street 49.50, hall 39.50, upper rails 32.00, middle floor 25.13, lower rails 18.50; the box is 150 × 23 × 33.5 m |
| M | OpenStreetMap, © OpenStreetMap contributors: the map of the inside, looked at on 25 December 2026 |
| P | Photos of Wikimedia Commons, measured by the lines that run together in them: [Bukit Bintang MRT station](https://commons.wikimedia.org/wiki/Category:Bukit_Bintang_MRT_station). For the platforms: "Bukit Bintang MRT Station Platform 1 (211212)", "Platform 2 (211212)", "02" and "03", "Platform 1 to Platform 2 (211212)", "platform 1 from escalator (211212)", "KG18A Bukit Bintang MRT Platform 2 20221215" (five photos), "SBK Line Bukit Bintang Station Platform 1 1", "SBK Line Bukit Bintang Escalators 1" and "2", "Bukit Bintang MRT Station platform 2", "platform (241213) 01" and "02". Taken from 2017 to December 2024 |
| P | Films of the channel [Jalan Jalan MRT](https://www.youtube.com/@jalanjalanmrt): [the walk the owner chose](https://www.youtube.com/watch?v=uB41XuiGTuo), [platform 1 to Pintu A](https://www.youtube.com/watch?v=SmSBLLaBLz0), [all Pintu](https://www.youtube.com/watch?v=xOrrJWXHXt0) |

Three ways of measuring (the engineers, the map, photos) agree to about 0.6 m.
