# Maluri (KG22, AG13) and the places around it

Looked up on 25 December 2026: the map (OpenStreetMap), Wikipedia, two station pages, Wikimedia Commons photos and Street View.
Code: `src/stations/maluri.js`, helpers in `src/stations/maluri/`, the walk in `src/transit/walks/maluri.js`, the entry `maluri` in
`shared/stations.js`. Photos, videos and map data are only for looking. Nothing of them is in the game or in the repository.
Names are written in plain letters, without logos. **This note grows while the place is built: the parts that are not built
yet say so.**

## Sources

| Short | What | Date |
| --- | --- | --- |
| OSM | OpenStreetMap through the Overpass API: the entrance nodes (`railway=subway_entrance`), the pavilions (`building=train_station`), the paths, steps and bridges of the station, the buildings of AEON, Sunway Velocity and the school, the bus stops | data of 25 December 2026 |
| Wiki | [Maluri station](https://en.wikipedia.org/wiki/Maluri_station) on Wikipedia | read 25 December 2026 |
| P1 | The page of the MRT station on mrt.com.my (an information site, not the operator): four entrances, which side each one is on, "AEON Maluri" | read 25 December 2026 |
| P2 | The page of the LRT station on klia2.info: the walk between the two stations is "about 2 minutes", paid area to paid area. The same page has doubtful claims (depth, "above the MRT station") that are **not** used | read 25 December 2026 |
| C1 | Wikimedia Commons, categories of the stations: Maluri MRT concourse and platform, Entrance A, B and D, the linkway between the LRT and the MRT, AEON Taman Maluri (photos from 2017, 2022, 2023, 2024) | looked at on 25 December 2026 |
| SV | Street View, May and September 2024: the three entrances and the road in front, the bus stops, AEON New Wing, the footway to Sunway Velocity | looked at on 25 December 2026 |

## The place in short

- **KG22** (MRT Kajang Line) is **under Jalan Cheras**: a concourse with the ticket gates, and below it an island platform. It is the last
  underground station before the line comes up to Taman Connaught and Kajang. The name "Maluri" has the naming rights "Maluri-AEON".
- **AG13** (LRT Ampang Line) is **raised**, over Jalan Cheras, 150 m to the south-south-west. It opened on 16 December 1996. It has a
  concourse with ticket gates and two **side** platforms (one for each direction), reached by stairs, escalators and lifts.
- **The way between the two is covered, and it stays inside the paid area on both ends.** From the MRT concourse, escalators, a lift and
  stairs go up to the building of **Entrance C**. From there a covered, glazed linkway about 100 m long on pillars leads to the LRT concourse.
  Nobody has to go through the street. About 2 minutes (P2).
- **AEON Taman Maluri** lies north-east of the MRT concourse. A long underground passage with its own AEON sign leads from the MRT
  concourse to its lower floor.
- **Sunway Velocity Mall** lies 250 m west-south-west. A covered footway along Jalan Cheras and then a covered escalator lead from
  Entrance B to its first level.

## Exits

Map nodes are in game metres (x east, z south, the Petronas Towers at 0, 0).

| Exit | Where (OSM) | Leads to | In the shared data before | Now |
| --- | --- | --- | --- | --- |
| A | node "Pintu A / Jln Cheras & Jln Jejaka" at (1709, 3595); the pavilion is 12 m east of it, on the east side of the road | Jalan Jejaka, AEON (north corner) | **missing** (the data had no exit there) | added |
| AEON | `subway_entrance` "AEON" at (1753, 3621): the end of the passage, at the west corner of the AEON New Wing | AEON, lower floor | named "A" and put here | kept as a way into AEON, named "AEON" |
| B | node "Pintu B / Jalan Cheras" at (1709, 3691); the pavilion is a long box beside the road on the west side | Sunway Velocity (west), bus stop, taxi | at (1709.3, 3693.2): right | kept |
| C | the building "Maluri MRT Station Linkway Building" at (1751, 3765) | not a street exit: the **link to the LRT**, paid to paid | at (1748.9, 3763.7): right | kept as the start of the walk |
| D | node "Pintu D" at (1795, 3723); the pavilion at (1785, 3714) | east side, Park and Ride, bus depot, bus stop, taxi | at (1802.6, 3722.9): 8 m too far east | moved to the node |

| Exit of the LRT | Where | Source |
| --- | --- | --- |
| Street entrance | unnamed `subway_entrance` at (1727.8, 3816.9), in the covered passage that runs under the station at ground level | OSM, P1 ("one more entrance for LRT Maluri station which is also a link to Jalan Cheras") |
| The way from the MRT | the end of the linkway at the west end of the concourse, near (1692, 3837) | OSM |

The old data of the LRT station had two made-up exits "A" and "B". They are replaced.

## The MRT station

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Structure | Wiki, C1 | Two levels under the road: a concourse with the gates, an island platform below | Depth: the data says the rails are at 26.9 m height, 17 m under the road. Not checked against a source |
| Concourse | C1 | A wide hall with white and pale grey panelled walls, a dark brown ceiling with long white strip lights, pale stone floor with black strips, white columns with thin green, yellow and blue stripes, groups of mosaic panels (yellow, blue, green, white squares), silver ticket gates, hanging signs "Pintu A / AEON", "Pintu B / Jln Cheras", "rapidKL Maluri LRT", "Park & Ride" | Width, length, number of gates: by eye from photos. The look of the Kajang Line (`lines/kajang.js`) was made from photos of this station and Cochrane |
| Platform | C1 | White wall panels with a green strip, black platform doors, a long white light strip in a dark ceiling, a light floor with black stripes, **benches in blocks of blue, yellow and green**, signs "Platform 1 / 2" | The colours of the benches: by eye |
| Theme | Wiki, C1 | Colourful square panels, a "New Generation" theme | The pattern of the panels: by eye, not the real one |
| Entrances A, B, D | C1, SV | One style: a flat white roof that reaches over the steps, a dark underside with downlights, glass walls, slanted pale columns at the corners, a black stone plinth, a short flight of steps with steel rails, a name beam "AEON Maluri 22"; mosaic panels on the back walls and, at B and D, on whole fronts | Sizes from the pavilions in OSM (A 561 m², B 832 m², D 437 m²); heights and the exact shape of the columns: by eye |
| Entrance C building | C1, OSM | A pavilion with a glass atrium and one corner clad in mosaic panels; beside it a black windowless block | Not built as a street building: the player walks through it on the way to the LRT |
| The passage to AEON | C1, OSM | A long underground corridor, white walls with a colourful painted band, a dark ceiling, an AEON sign, wood-slat walls near the mall | The real corridor bends; ours is made of rectangles |

## The LRT station

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Structure | OSM, C1 | A raised station over Jalan Cheras, a station building at ground level with a covered passage through it, two side platforms | |
| Look | C1 | The standard look of the Ampang Line (`lines/ampang.js`): red-clad base, blue "Maluri" name signs | Ground floor details: the passage with a small shop, the colours of the concourse (teal and pale tiles, dark red ceiling) are only seen in old photos (2017 and 2022). Not checked on site |
| Public bridge | OSM | A blue steel arched footbridge, 79 m, joins the concourse with the east side (Park and Ride) | **Not built**. It is a different bridge from the covered linkway to the MRT |

## The way between the lines

This is what the game teaches: from the MRT platform to the LRT platform and back.

| Step | Source | What we build |
| --- | --- | --- |
| 1. From the MRT platform up to the concourse (escalators at the two ends) | C1 | The usual platform with an escalator at each end |
| 2. Along the paid concourse to its south-east end | OSM | The paid half of the hall, 45 m |
| 3. A way up to the building of Entrance C: escalators, a lift and stairs, 47 m long on the map | OSM (`highway=steps`, `conveying`) | An escalator up (the lift and the stairs are not built) |
| 4. In the building of Entrance C, a hall with mosaic panels, a sign "MRT / AEON Maluri / 22" | C1 | A short hall |
| 5. The covered linkway, 99 m, on pillars: first south-south-east, then west-south-west | OSM | A glazed box with white panels and strip lights, grey floor with a dark guide strip |
| 6. At the LRT: a short covered walk down to the concourse of the LRT, west end | OSM | A short level piece |
| 7. In the LRT concourse (still in the paid area), to the stairs and escalators of the side platforms | C1 | The shared look of the Ampang Line |

No ticket gate is passed on this way (P2 and OSM `access=customers` on the bridge). The player must choose the platform by direction
before going up, because the two platforms are separate.

## Around the stations

| Part | Source | What we know | Still differs, and why |
| --- | --- | --- | --- |
| AEON New Wing | OSM, C1, SV | 5 levels; a large pale box with a taller square tower at the corner; the name in magenta letters at the top; a grid pattern of panels | The map says the New Wing is 5 levels and 7,447 m²; the real look has more details than we build |
| AEON Old Wing | OSM, SV | The older building on the north-east side, same name | Looked at less. By eye |
| Sunway Velocity Mall | OSM, C1 | A large mall, with colourful mosaic panels and a red-lit dome | **Its north-west wall is already built in `cochrane/street.js`.** Maluri builds the side along Jalan Cheras and the way up from the footway |
| SMK Yaacob Latiff | OSM | A secondary school with pitches, 220 m north of the Sunway Velocity phase 1 site | Not looked at |
| Bus stops | OSM, SV | "MRT Maluri Pintu B / AEON Maluri (Opp)" KL874; "LRT Maluri" KL361; "LRT/MRT Maluri Pintu D" KL869 | Line numbers on the boards: not known |

## Not known yet (25 December 2026)

- Whether the lift in the building of Entrance C is for the public.
- The real number and position of the fare gates in the MRT concourse and the LRT concourse.
- What the AEON passage looks like in its middle part.
- The inside of Sunway Velocity and AEON: **not built**. The player can walk up to the doors.
- The walking videos of the way between the stations were not watched yet.
