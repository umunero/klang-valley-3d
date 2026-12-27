# Maluri (KG22, AG13) and the places around it

Looked up on 25, 26 and 27 December 2026: the map (OpenStreetMap), Wikipedia, two station pages, Wikimedia Commons photos, Street View (not any more, Google
forbids it) and the photos of KL Walk Guide. Code: `src/stations/maluri.js`, helpers in `src/stations/maluri/`, the walk in `src/transit/walks/maluri.js`, the entry
`maluri` in `shared/stations.js`. Photos, videos and map data are only for looking. Nothing of them is in the game or in the repository. Names are written in plain
letters, without logos. How it is built and what is open: `docs/handover/maluri.md`. Heights read from pictures are good to 1 or 2 m and say "by eye".

## Where it stands (27 December 2026)

The owner chose this station on 27 December 2026 ("Maluri next"). It is on the branch `main-q0kjph`, joined with the newest `main`. It is not in `main` yet: the owner has to see it first.

- **Built, 25 and 26 December:** the MRT station KG22 with its hall, gates and the exits A, A2, B and D; the LRT station AG13; the walk between the lines in both
  directions; AEON (both wings), Sunway Velocity (footway, escalator, bridge), SMK Yaacob Latiff, bus stops, paving.
- **Built anew on 27 December, after the photos of KL Walk Guide:** the covered way (glass on both sides, white, flat roof), the hall of glass at the head of the long
  escalator, the roof and the white columns of the LRT station, and its street exit at the east end.
- **The ticket hall of the MRT, built anew on 27 December** after the same photos and a simple plan that the owner has said yes to: [what the real one looks like, and what differs](#the-real-ticket-hall-measured-on-27-december-2026).
- **Missing:** see "Not known" at the end and "What is open at Maluri" in `docs/handover/maluri.md`.

## Sources

| Short | What | Date |
| --- | --- | --- |
| OSM | OpenStreetMap through the Overpass API: the entrance nodes (`railway=subway_entrance`), the pavilions (`building=train_station`), the paths, steps and bridges of the station, the buildings of AEON, Sunway Velocity and the school, the bus stops | data of 25 December 2026 |
| Wiki | [Maluri station](https://en.wikipedia.org/wiki/Maluri_station) on Wikipedia | read 25 December 2026 |
| P1 | The page of the MRT station on mrt.com.my (an information site, not the operator): four entrances, which side each one is on, "AEON Maluri" | read 25 December 2026 |
| P2 | The page of the LRT station on klia2.info: the walk between the two stations is "about 2 minutes", paid area to paid area. The same page has doubtful claims (depth, "above the MRT station") that are **not** used | read 25 December 2026 |
| C1 | Wikimedia Commons, categories of the stations: Maluri MRT concourse and platform, Entrance A, B and D, the linkway between the LRT and the MRT, AEON Taman Maluri (photos from 2017, 2022, 2023, 2024) | looked at on 25 December 2026 |
| SV | Street View, May and September 2024: the three entrances and the road in front, the bus stops, AEON New Wing, the footway to Sunway Velocity, and (26 December) Entrance C from Jalan Cheras | looked at on 25 and 26 December 2026 |
| C2 | Wikimedia Commons, "AG13 KG22 Maluri LRT–MRT Entrance C" and "AG13 Maluri LRT Pedestrian Bridge" (30 November 2024), the photos from which the building of Entrance C is made | looked at on 26 December 2026 |
| KW | KL Walk Guide: five walks with about 80 photos of 2019 and 2022, step by step: [the MRT station](https://www.klwalkguide.com/2019/03/kuala-lumpur-maluri-mrt-station.html), [from the MRT to the LRT](https://www.klwalkguide.com/2019/03/kuala-lumpur-from-maluri-mrt-station-to.html), [from the LRT to the MRT](https://www.klwalkguide.com/2019/03/kuala-lumpur-from-maluri-lrt-station-to.html), [to AEON](https://www.klwalkguide.com/2022/12/mrt-maluri-to-aeon-2-minutes.html), [to Sunway Velocity](https://www.klwalkguide.com/2022/12/mrt-maluri-station-to-sunway-velocity-3.html). **Careful:** its photo "LRT Maluri Station" with a platform shows Pudu: the plate on the column there reads "SP10 Pudu", and two more photos have signs to Putra Heights, where no train from Maluri goes | looked at on 27 December 2026 |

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
| Street entrance | unnamed `subway_entrance` at (1727.8, 3816.9), in the covered passage that runs under the station at ground level | OSM, P1 ("one more entrance for LRT Maluri station which is also a link to Jalan Cheras"). In the game: exit A, stairs down from the east end wall of the hall to that place |
| The way from the MRT | the end of the linkway at the west end of the concourse, near (1692, 3837) | OSM |

The two exits "A" and "B" that the data script had made up for the LRT station (stairs down from both long walls of the hall) are gone since 27 December 2026. What the
real stairs and escalators there look like is not known: ours are the ones of the Ampang Line.

## The MRT station

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Structure | Wiki, C1 | Two levels under the road: a concourse with the gates, an island platform below | Depth: the data says the rails are at 26.9 m height, 17 m under the road. Not checked against a source |
| Concourse | KW, C1 | A wide low hall with a pale floor, white panelled walls, a dark ceiling with long white lamps across, white columns with a stripe of green, ochre or lime glass, a wall of coloured upright tiles, and signs like the real ones: see "The real ticket hall" below | The same table says what differs |
| Platform | C1 | White wall panels with a green strip, black platform doors, a long white light strip in a dark ceiling, a light floor with black stripes, **benches in blocks of blue, yellow and green**, signs "Platform 1 / 2" | The colours of the benches: by eye |
| Theme | Wiki, C1 | Colourful square panels, a "New Generation" theme | The pattern of the panels: by eye, not the real one |
| Entrances A, B, D | C1, SV | One style: a flat white roof that reaches over the steps, a dark underside with downlights, glass walls, slanted pale columns at the corners, a black stone plinth, a short flight of steps with steel rails, a name beam "AEON Maluri 22"; mosaic panels on the back walls and, at B and D, on whole fronts | Sizes from the pavilions in OSM (A 561 m², B 832 m², D 437 m²); heights and the exact shape of the columns: by eye |
| Entrance C building | OSM, C2, SV | See "The building of Entrance C" below | Built: `src/stations/maluri/link.js` |
| The passage to AEON | KW, C1, OSM | A straight corridor of 22 m with white walls and a dark ceiling; at its end a white beam with the name AEON, behind it walls of pale wood with posters | The big advertisement on its right wall is not built |

## The LRT station

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Structure | OSM, C1 | A raised station over Jalan Cheras, a station building at ground level with a covered passage through it, two side platforms | |
| Roof | KW, one photo from the hall of glass | A low arc over each platform, which reaches about 2 m farther than the columns and ends in a thick round gutter; over both tracks a higher dark cap on white trusses, with bright strips; a pale band at the open end; rain pipes at the columns; the middle part is wider. Compared from the same spot: it fits (`src/stations/maluri/lrt.js`) | The sizes are read from the photo, good to 20 cm. **The real roof ends about 34 m from the middle, ours covers the whole platform**, because the trains of the game are 117 m long |
| Columns | KW, a photo of the hall | Thick, round, white | The real ones have a rough surface with grooves |
| Platform | none | | **No photo shows it**: the floor, the wall and the benches are the ones of the Ampang Line |
| Look | C1 | The standard look of the Ampang Line (`lines/ampang.js`): red-clad base, blue "Maluri" name signs | Ground floor details: the passage with a small shop, the colours of the concourse (teal and pale tiles, dark red ceiling) are only seen in old photos (2017 and 2022). Not checked on site |
| Pale tower | KW | | North of the platform stands a square pale tower, 4.2 to 4.6 m wide, with a small arched roof. It is not in the map, and one photo does not say where it is (16 to 38 m west of the middle): **not built** |
| Public bridge | OSM, C2 | A blue steel arched footbridge, 79 m, joins the concourse with the east side (Park and Ride) | **Not built**. It is a different bridge from the covered way to the MRT |
| Red base | C2 | The photos from the street show a red wall with grey shutters under the hall and a blue name board "MALURI" | **Not built** (the look of the Ampang Line is kept as it is). Not clear whether it is a shop or the cladding of the hall |

## The way between the lines

This is what the game teaches: from the MRT platform to the LRT platform and back.

| Step | Source | What we build |
| --- | --- | --- |
| 1. From the MRT platform up to the concourse (escalators at the two ends) | C1 | The usual platform with an escalator at each end |
| 2. Along the paid concourse to its south-east end | OSM, KW | The paid half of the hall |
| 3. A way up to the building of Entrance C: two escalators side by side with a fixed stair beside them, and a lift, 47 m long on the map | OSM (`highway=steps`, `conveying`), KW | One escalator up, 29 m long (the lift and the stairs are not built) |
| 4. In the building of Entrance C: a hall of glass at the head of the escalator | KW | Panes from the floor to a white ceiling 4.7 m high, a grid of dark steel with a thick beam across, steel rails, grey granite, a white frame round the way out and beside it a column of pale panels that leans (`glasshall.js`). One walks everywhere in it. Made up, because no photo shows them: its wall at the escalator and its south-east end |
| 5. The covered way, 99 m, on pillars: first a short way south-south-east, then west-south-west over Jalan Cheras | OSM, KW | 5.5 m wide, glass on both sides from the floor to the ceiling, a white column in place of every sixth post, steel rails, a white ceiling with one short lamp behind the other, grey granite, a dark strip for the blind, outside a white edge and a grey pipe along the flat roof (`bridge.js`). Good to 10 or 20 cm |
| 6. At the LRT: a short covered walk to the concourse of the LRT, west end | OSM | Two short level pieces and a door in the north wall of the hall. Not built: a white board over the door, "MRT, AEON Maluri, SBK 22" (KW) |
| 7. In the LRT concourse (still in the paid area), to the stairs and escalators of the side platforms | C1, KW | The hall of the Ampang Line with white columns and a pale ceiling |

No ticket gate is passed on this way (P2, KW and OSM `access=customers` on the bridge). It takes about 2 minutes (P2, KW). The player must choose the platform by direction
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
| The pavilion at the south-east end | SV, C2, KW | Lower, white flat roof with a deep edge, glass walls above a base of mosaic panels; the covered way starts there | Its roof is higher over the ground than by eye in the photos (8 to 9 m), because the covered way is 6.8 m up in the game. The real glass leans; ours is straight. The "MRT" sign: not built (no logos) |
| What is inside | KW | The hall of glass at the head of the escalator, see step 4 above. One sees it from the street, too | The high part of the building is empty: nobody can look into it |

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

## The real ticket hall, measured on 27 December 2026

From the photos of KW, with the columns, the tiles and the doors as a ruler, and the map. Metres, as in `src/stations/maluri/plan.js`: u along the platform from its middle, it grows to the
north-north-west (Jalan Jejaka); v across, it grows to the east-north-east (AEON). Good to about half a metre. The game was compared with the photo of the northern gates from the very same spot, with the
same lens: columns, machines, office, counter, lamps and signs lie where they lie there.

| Part | What the photos show | In the game |
| --- | --- | --- |
| The box | About 150 × 36 m below the road. People walk in 25.5 m of its width (v −12 to +13.4). The ceiling hangs at 2.8 to 2.9 m | 3 m: the signs of the way to the LRT need the room |
| Columns | In pairs every 10.5 m (u 45.1, 34.6, 24.1, 13.6, 3.1, −7.4, −17.9, −28.4), 1.7 × 0.8 m, white panels that end at 0.87, 1.58 and 2.22 m, black foot, on two sides one stripe of coloured glass 0.46 m wide (green, ochre, lime). One row at v −4, the other at v +3.9 in the north and +6.2 in the south | The same. The colours of the pairs at u 3.1, 13.6 and 24.1 are made up |
| Gates in the north | Across the hall at u 28, v −0.9 to +3.9: 5 lanes, the west one for wheelchairs. Over them "Pintu A \| AEON" to the right and "Pintu B \| Jln Cheras" to the left | 5 lanes, but the row begins at v −2.7: the lanes of the game are wider. They stay open for everybody, as at all stations |
| Counter | One, 2 m behind these gates, u 30 to 34: it begins at a white pillar, its front goes round a corner of 1 m and then along the way through the gates (v −1.7). White, with a black shelf at only 0.75 m, glass up to 2.25 m, and a glossy white band from there to the ceiling. Who is inside the gates can stand before it, too | The same. How the place before it is closed towards the gates no photo shows: a pane of glass |
| Machines | Three, in the north-north-west wall (u 56, v 1.4 to 5.2), between white doors. East of them the station office with dark windows (u 54, v 12 to 19) | The same |
| Gates in the south | They stand **along** the hall, not across: u −28 to −22.5 at v +2.4 to +3.8, about 5 lanes. They are for Pintu D | The same, 5 lanes |
| Free aisle | A fence of glass 1.25 m high at v +4 parts it from the paid hall. It runs along a wall of coloured upright tiles (yellow, blue, white, grey-green, ochre, v +13.4), so one walks from the north hall to Pintu D without a ticket | The same. The pattern of the tiles is made up |
| Pintu A and AEON | A corridor at u 31 to 40, 22 m long. At its end the entrance of AEON is straight ahead (level B2), and the escalators and the lift of Pintu A go up to the left | The same. AEON begins with stairs, because the game has no rooms of the mall |
| Pintu B | A lobby behind the counter, at least 9 m wide; then to the right two escalators and a lift | One escalator beside stairs, as at all exits of the game |
| Pintu D | A passage opposite the gates in the south, u −29.5 to −21. How one goes up from there no photo shows | To the left, a guess after the map |
| Way to the LRT | It begins at the south end of the white west wall (u −29 to −35.5), where the signs say "Maluri LRT". The toilets are at that corner | The same. The arm is 11 m longer, because the escalator of the game is shorter |
| Lift to the platforms | At the south end wall, u −33.5 to −35.5 in the middle | Only its doors: one cannot ride in it |
| Lamps | Long and white, across the hall, about every 2.6 m: four from one pair of columns to the next. Over the escalators a gap of 3 m. Under the ceiling flat pale beams over the rows of columns | The same |
| Floor, walls, ceiling | Pale grey speckled floor, polished, also behind the gates; dark strips for the blind. White panels, in some places grey ones with white joints, about 2.2 × 0.62 m. Brown-grey metal ceiling | The panels are 2.4 × 0.7 m |
| Signs | White boards with a dark frame and dark letters, English in orange, 2.2 to 2.4 m wide and 0.55 m high, with three rows | 2.5 × 0.6 m. What the backs say is made up after the way there. The blue signs to the lines are those of the game |

## Not known (27 December 2026)

- Whether the lift in the building of Entrance C is for the public.
- How the ways to Pintu B and Pintu D go up from the ticket hall, where the door of the toilets is, and how far the coloured wall goes.
- The platforms of the LRT station: floor, wall and benches. And its gates.
- What the AEON passage looks like in its middle part.
- The inside of Sunway Velocity and AEON: **not built**.
- How far the mosaic goes round the building of Entrance C, and its real height.
- The walking videos of the way between the stations were not watched.
