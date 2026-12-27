# Maluri (KG22, AG13) and the places around it

Looked up on 25 and 26 December 2026: the map (OpenStreetMap), Wikipedia, two station pages, Wikimedia Commons photos and Street View.
Code: `src/stations/maluri.js`, helpers in `src/stations/maluri/`, the walk in `src/transit/walks/maluri.js`, the entry `maluri` in
`shared/stations.js`. Photos, videos and map data are only for looking. Nothing of them is in the game or in the repository.
Names are written in plain letters, without logos. How it is built and what is open: `docs/handover/maluri.md`. Heights read from
pictures are good to 1 or 2 m and say "by eye".

## Where it stands (26 December 2026): rests, because of issue 61

Branch `place-maluri`, pushed, no pull request, not in `main`. The work was stopped on purpose, so that everybody can work on the inside of Bukit Bintang first.
Nothing is half done. The last change of code is `c89cb0d`: there `npm test` passed (1094 of 1094) and `npm run build` passed. After it only documents changed.

- **Built:** the MRT station KG22 with its hall, gates and the exits A, A2, B and D; the LRT station AG13 in the look of the Ampang Line; the walk between the lines in both
  directions (house of Entrance C, covered way); AEON (both wings), Sunway Velocity (footway, escalator, bridge), SMK Yaacob Latiff, bus stops, paving. A bot walks 10 routes from the
  exits to the doors of AEON and Sunway Velocity and reaches every goal (`docs/handover/maluri-routes.js`).
- **Missing:** see "Not known" at the end and "What is open at Maluri" in `docs/handover/maluri.md`. The main things: the inside of AEON, Sunway Velocity and the house of Entrance C;
  the real inside of the covered way (blue frame, arched roof); the real street entrance of AG13 (its exits are the generic A and B, see "The LRT station"); the red base and the blue
  name sign of AG13; the blue arched footbridge to Park and Ride (79 m); the AEON Old Wing is 16 m high here, the real one 18 to 21 m. Not checked at all: a real phone, Safari,
  Firefox, `npm run check:devices`; the way from the LRT to the MRT is walked by the tests, but there are no pictures of it in that direction.
- **Sources I still wanted to look at:** the walking videos of the way between the stations (never watched); more photos of the inside of the covered way and of the concourse of AG13;
  the real number and place of the fare gates; the real height of the Old Wing; the bus lines of the stops (the Rapid KL route list); whether the lift in the house of Entrance C is
  for the public; the middle part of the AEON passage.
- **Next step:** (1) join `main` into the branch, run `npm test` and `npm run build` (through `queue.sh`) and tell the lead; the lead opens the pull request when the owner wants
  the place back. (2) Then the open points, in this order: pictures of the way from the LRT to the MRT; the street entrance of AG13 (the shared model of raised stations has no exit
  through an end wall: see "Needed from the shared code" in the handover); the height of the Old Wing; the inside of the covered way. (3) The insides of the malls only if the owner asks.

## Sources

| Short | What | Date |
| --- | --- | --- |
| OSM | OpenStreetMap through the Overpass API: the entrance nodes (`railway=subway_entrance`), the pavilions (`building=train_station`), the paths, steps and bridges of the station, the buildings of AEON, Sunway Velocity and the school, the bus stops | data of 25 December 2026 |
| Wiki | [Maluri station](https://en.wikipedia.org/wiki/Maluri_station) on Wikipedia | read 25 December 2026 |
| P1 | The page of the MRT station on mrt.com.my (an information site, not the operator): four entrances, which side each one is on, "AEON Maluri" | read 25 December 2026 |
| P2 | The page of the LRT station on klia2.info: the walk between the two stations is "about 2 minutes", paid area to paid area. The same page has doubtful claims (depth, "above the MRT station") that are **not** used | read 25 December 2026 |
| C1 | Wikimedia Commons, categories of the stations: Maluri MRT concourse and platform, Entrance A, B and D, the linkway between the LRT and the MRT, AEON Taman Maluri (photos from 2017, 2022, 2023, 2024) | looked at on 25 December 2026 |
| SV | Street View, May and September 2024: the three entrances and the road in front, the bus stops, AEON New Wing, the footway to Sunway Velocity, and (26 December) Entrance C from Jalan Cheras | looked at on 25 and 26 December 2026 |
| C2 | Wikimedia Commons, "AG13 KG22 Maluri LRT–MRT Entrance C" and "AG13 Maluri LRT Pedestrian Bridge" (30 November 2024), the photos from which the building of Entrance C and the covered way are made | looked at on 26 December 2026 |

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
| A2 | `subway_entrance` "AEON" at (1753, 3621): the end of the passage, at the west corner of the AEON New Wing. Its sign in the hall says "Pintu A \| AEON", and the boards of the game have room for a letter and a digit only, so it is **A2** | AEON, lower floor | named "A" and put here | named "A2" |
| B | node "Pintu B / Jalan Cheras" at (1709, 3691); the pavilion is a long box beside the road on the west side | Sunway Velocity (west), bus stop, taxi | at (1709.3, 3693.2): right | kept |
| C | the building "Maluri MRT Station Linkway Building" at (1751, 3765) | not a street exit: the **link to the LRT**, paid to paid | at (1748.9, 3763.7): right | kept as the start of the walk |
| D | node "Pintu D" at (1795, 3723); the pavilion at (1785, 3714) | east side, Park and Ride, bus depot, bus stop, taxi | at (1802.6, 3722.9): 8 m too far east | moved to the node |

| Exit of the LRT | Where | Source |
| --- | --- | --- |
| Street entrance | unnamed `subway_entrance` at (1727.8, 3816.9), in the covered passage that runs under the station at ground level | OSM, P1 ("one more entrance for LRT Maluri station which is also a link to Jalan Cheras"). **Not drawn by the file:** the shared look of the Ampang Line draws its stairs |
| The way from the MRT | the end of the linkway at the west end of the concourse, near (1692, 3837) | OSM |

The data of the LRT station still has the two exits "A" and "B" that the data script made up (stairs down from both long walls of the hall, at 17.5 m from
its middle): they are **not replaced**. The street entrance of the map lies at the east end of the hall (in the station's own frame: 21.7 m along, 0.4 m across),
and the model of a raised station has no exit through an end wall. Not checked against the real stairs.

## The MRT station

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Structure | Wiki, C1 | Two levels under the road: a concourse with the gates, an island platform below | Depth: the data says the rails are at 26.9 m height, 17 m under the road. Not checked against a source |
| Concourse | C1 | A wide hall with white and pale grey panelled walls, a dark brown ceiling with long white strip lights, pale stone floor with black strips, white columns with thin green, yellow and blue stripes, groups of mosaic panels (yellow, blue, green, white squares), silver ticket gates, hanging signs "Pintu A / AEON", "Pintu B / Jln Cheras", "rapidKL Maluri LRT", "Park & Ride" | Width, length, number of gates: by eye from photos. The look of the Kajang Line (`lines/kajang.js`) was made from photos of this station and Cochrane |
| Platform | C1 | White wall panels with a green strip, black platform doors, a long white light strip in a dark ceiling, a light floor with black stripes, **benches in blocks of blue, yellow and green**, signs "Platform 1 / 2" | The colours of the benches: by eye |
| Theme | Wiki, C1 | Colourful square panels, a "New Generation" theme | The pattern of the panels: by eye, not the real one |
| Entrances A, B, D | C1, SV | One style: a flat white roof that reaches over the steps, a dark underside with downlights, glass walls, slanted pale columns at the corners, a black stone plinth, a short flight of steps with steel rails, a name beam "AEON Maluri 22"; mosaic panels on the back walls and, at B and D, on whole fronts | Sizes from the pavilions in OSM (A 561 m², B 832 m², D 437 m²); heights and the exact shape of the columns: by eye |
| Entrance C building | OSM, C2, SV | See "The building of Entrance C" below | Built: `src/stations/maluri/link.js` |
| The passage to AEON | C1, OSM | A long underground corridor, white walls with a colourful painted band, a dark ceiling, an AEON sign, wood-slat walls near the mall | The real corridor bends; ours is made of rectangles |

## The LRT station

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Structure | OSM, C1 | A raised station over Jalan Cheras, a station building at ground level with a covered passage through it, two side platforms | |
| Look | C1 | The standard look of the Ampang Line (`lines/ampang.js`): red-clad base, blue "Maluri" name signs | Ground floor details: the passage with a small shop, the colours of the concourse (teal and pale tiles, dark red ceiling) are only seen in old photos (2017 and 2022). Not checked on site |
| Public bridge | OSM | A blue steel arched footbridge, 79 m, joins the concourse with the east side (Park and Ride) | **Not built**. It is a different bridge from the covered linkway to the MRT |
| Red base | C2 | The photos from the street show a red wall with grey shutters under the hall and a blue name board "MALURI" | **Not built** (the look of the Ampang Line is kept as it is). Not clear whether it is a shop or the cladding of the hall |

## The way between the lines

This is what the game teaches: from the MRT platform to the LRT platform and back.

| Step | Source | What we build |
| --- | --- | --- |
| 1. From the MRT platform up to the concourse (escalators at the two ends) | C1 | The usual platform with an escalator at each end |
| 2. Along the paid concourse to its south-east end | OSM | The paid half of the hall, 45 m |
| 3. A way up to the building of Entrance C: escalators, a lift and stairs, 47 m long on the map | OSM (`highway=steps`, `conveying`) | An escalator up (the lift and the stairs are not built) |
| 4. In the building of Entrance C, the top of the escalator, then a short landing | C2, OSM | The landing, a 7° turn, closed walls (the building has no inside that can be seen) |
| 5. The covered linkway, 99 m, on pillars: first a short way south-south-east, then west-south-west over Jalan Cheras | OSM, C2 | A box 4.8 m wide with white panels, glass from 1.1 to 2.6 m, strip lights, a grey floor and a **blue roof** (as in the pictures; the real roof is arched, ours is flat), concrete piers |
| 6. At the LRT: a short covered walk to the concourse of the LRT, west end | OSM | Two short level pieces and a door in the north wall of the hall |
| 7. In the LRT concourse (still in the paid area), to the stairs and escalators of the side platforms | C1 | The shared look of the Ampang Line |

No ticket gate is passed on this way (P2 and OSM `access=customers` on the bridge). The player must choose the platform by direction
before going up, because the two platforms are separate.

## The building of Entrance C

OpenStreetMap way 516568226 ("Maluri MRT Station Linkway Building", `building=train_station`, layer 1) has ten corners: an L of 61 m
along Jalan Cheras, 11 m wide at the north-west and 16 m wide at the south-east. The long escalator (OSM: 47 m, ours: 29 m) lies inside it,
along its axis. It is built in `src/stations/maluri/link.js` as one closed block that people bump into, with the opening where the covered way goes out.

| Part | Source | Matches | Differs, or by eye |
| --- | --- | --- | --- |
| Outline | OSM | The L of the map, within 4.5 m at every corner (test) | Four tiny jogs of the map (under 1 m) are left out |
| The long wall along the road (east-north-east) | SV (May 2024), C2 | Dark grey, flat, no windows, a white band at the foot and a black stone plinth | Height 14.6 m by eye (read from the picture of the road, good to 2 m). The real wall has fine vertical fins, ours has the panel joints of the shared material |
| Mosaic | C2, SV | Panels in yellow, blue, green, orange, white and grey in columns of changing width, on the end over the pavilion, on the wall towards the covered way, and as a crown (to 17.4 m) along the road | The pattern is made up. The real panels are thinner. Where the mosaic stops on the other walls: not known |
| The pavilion at the south-east end | SV, C2 | Lower, white flat roof with a deep edge, glass walls above a base of mosaic panels; the covered way starts there | Its roof is 10.9 m over the ground because the covered way is 6.8 m up and 3.1 m high in the game (the real roof is lower, by eye 8 to 9 m). The real glass leans; ours is straight. The "MRT" sign: not built (no logos) |
| What is inside | none | | **Nothing is drawn inside**: the walls are one-sided and closed; the escalator, the landing and the first 9 m of the covered way are in the building |

## Around the stations

| Part | Source | What we know | Still differs, and why |
| --- | --- | --- | --- |
| AEON New Wing | OSM, C1, SV | 5 levels, a pale box with a taller tower (about 21 x 13 m, 34 m over the roof) at the south corner with an X lattice and the name in magenta letters; tall glazed slots and X frames on the south-west face, cream fins on the west wall, a door with a canopy at the south-west face | Heights follow the generic box (19.9 m); the 34 m of the tower, the number of the frames and the fins are by eye |
| AEON Old Wing | OSM, SV | The older building to the north-east, 163 m along the road: white wall over timber slats, three rows of dark slots, dark doors, the name near the west end | Built at 16 m; the real wing is about 18 to 21 m. The back is simplified. No loading canopies |
| Walks to AEON | OSM, C1 | Paving and tactile paving from entrance A to the apron at the door; entrance D: the covered footway over the junction of Jalan Jejaka to the south-east front of AEON (as far as (1849, 3644)); entrance B: the footway to its bus stop; white barrel-vault covered walkways along the south-east front; six "AEON Maluri" posts | The way from A has no footway in OSM: it is by eye. **B has no way to AEON on the street**: Jalan Cheras lies between and the map has no crossing; the real way is the underground passage. The walkway of D goes on to (1989, 3563) in the map and is not built beyond (1849, 3644) |
| Sunway Velocity Mall | OSM, C1, SV | A large mall: dark ground floor, patchwork panels in yellow, orange, coral and white on the south wall, a blue ribbon and a red edge; the orange ribbed drum with the dome and a silver crown with the name; a blue glass cylinder; the hotel tower over the south podium | Height 31.5 m by eye (the generic box is 22 m). Number of bands of the drum, the colours of the panels, and the size and place of the hotel tower (34 x 18 m at (1373, 3380), 86 m) are by eye. **Its north-west wall is built in `cochrane/street.js`** and left alone |
| The way to Velocity | OSM, C1, SV | A covered footway from the MRT end (grey metal roof on slim white posts, lit underneath), a covered escalator of 34 m (red side wall, black handrails, sloping roof, 5.8 m up) and the covered bridge over Jalan Cheras with its name on both sides | The map has the footway without a roof and the escalator not at all (a link in `shared/stations.js` holds its walls). The footway roof ends at the foot of the escalator; west of it the way stays open. The piers are plain grey, the real ones are red-orange |
| SMK Yaacob Latiff | OSM, SV | Seven blocks (11.5 and 15.2 m) with cream walls, a maroon band and column at each bay, louvred window ribbons, a cornice and a red-brown hip roof; the high mustard wall along Lorong Peel; a low coral fence with balusters, brick gate pillars, a blue name board, the open gate, a white guardhouse, a grey zinc walkway on poles, a flagpole with the flag, two coconut palms | Floor lines, the gate leaves, the palms, the flagpole and the 9 m spacing of the wall openings are by eye. The crest is not drawn. The pitches and courts are the shared ones |
| Bus stops | OSM, SV | "MRT Maluri Pintu B / AEON Maluri (Opp)" KL874; "LRT Maluri" KL361; "LRT/MRT Maluri Pintu D" KL869 | Line numbers on the boards: not known |

## Not known (26 December 2026)

- Whether the lift in the building of Entrance C is for the public.
- The real number and position of the fare gates in the MRT concourse and the LRT concourse.
- What the AEON passage looks like in its middle part.
- The inside of Sunway Velocity and AEON, and of the building of Entrance C: **not built**.
- The real inside of the covered way (the pictures show a blue steel frame with an arched translucent roof, a concrete parapet and mesh above it); ours is a closed box with a blue roof.
- How far the mosaic goes round the building of Entrance C, and its real height.
- The walking videos of the way between the stations were not watched.
