# KLCC (KJ10) and the buildings around it

Looked up on 25 December 2026, in three rounds: first photos and the map, then walking videos, Street View of Jalan Ampang and the
page of the operator, then the platform (photo of 2021 and the walk of 2022, frame by frame). Code: `src/stations/klcc.js` and `src/stations/klcc/` (`boards.js`, `street.js`, `entrance.js`), the entry
`klcc` in `shared/stations.js`. Photos, videos and map data are only for looking. Nothing of them is in the game or in the
repository. The videos were watched through screenshots, without sound.

## Sources

| Short | What | Date |
| --- | --- | --- |
| OSM | OpenStreetMap through the Overpass API: the entrances (nodes 3308608988 and 3308608989), the steps (ways 1270912037 and 1270912038), the tunnel (ways 666495556, 88.6 m, and 1096200850), Avenue K (way 390547190), Suria KLCC (building way 23034336), the covered drive in front of it (roof way 567789248, road way 777859669), Menara Maxis, bus stops KL94 and KL2301 | data of 24 and 25 December 2026 |
| Wiki | [KLCC LRT station](https://en.wikipedia.org/wiki/KLCC_LRT_station) on Wikipedia | read 25 December 2026 |
| OP | The page of the operator for the station (mrt.com.my, LRT Kelana Jaya Line, KLCC): the list of what the station has, and 14 photos. The photos have no dates (one shows Hari Raya, the year is not known) | read 25 December 2026 |
| P1 | Commons, [KLCC LRT Station ground left entrance](https://commons.wikimedia.org/wiki/File:KLCC_LRT_Station_ground_left_entrance_(211031).jpg) and [ground right entrance](https://commons.wikimedia.org/wiki/File:KLCC_LRT_Station_ground_right_entrance_(211031).jpg) | photos of 31 October 2021 |
| P2 | Commons, [concourse](https://commons.wikimedia.org/wiki/File:KLCC_LRT_Station_concourse_(211031).jpg), [platform](https://commons.wikimedia.org/wiki/File:KLCC_LRT_Station_platform_(211031).jpg), [Avenue K entrance](https://commons.wikimedia.org/wiki/File:KLCC_LRT_Station_Avenue_K_entrance_(211031).jpg), [Ampang Tunnel entrance](https://commons.wikimedia.org/wiki/File:KLCC_LRT_Station_Ampang_Tunnel_entrance_(211031).jpg), [Suria KLCC entrance](https://commons.wikimedia.org/wiki/File:KLCC_LRT_Station_Suria_KLCC_entrance_(211031).jpg) | photos of 31 October 2021 |
| P3 | Commons, [KJ10 KLCC LRT Concourse](https://commons.wikimedia.org/wiki/File:KJ10_KLCC_LRT_Concourse_20260101_151247.jpg) (the exit sign) | photo of 1 January 2026 |
| P4 | Commons, [KLCC LRT station faregates](https://commons.wikimedia.org/wiki/File:KLCC_LRT_station_faregates.jpg) and the [location map](https://commons.wikimedia.org/wiki/File:KLCC_LRT_station_map_(20240408_173330).jpg) | uploaded 2025; map photo of 8 April 2024 |
| P5 | Commons, [Avenue K (entrance)](https://commons.wikimedia.org/wiki/File:Avenue_K_(entrance),_Kuala_Lumpur.jpg), [Suria KLCC (Ampang exit)](https://commons.wikimedia.org/wiki/File:Suria_KLCC_(Ampang_exit),_Kuala_Lumpur.jpg), [Park KLCC and Suria KLCC](https://commons.wikimedia.org/wiki/File:2016_Kuala_Lumpur,_Park_KLCC_i_Suria_KLCC.jpg), [Convention Centre, north-east](https://commons.wikimedia.org/wiki/File:Kuala_Lumpur_Convention_Centre_(northeastern_exterior),_Kuala_Lumpur.jpg) | uploaded in 2026; the photos themselves are older (the 2016 one is dated) |
| V1 | Video "Walking From KLCC Station To Avenue K" (Walking Withme), `U5uevfFmmEQ`, 13:15. It starts on the platform: frames at 0:02, 0:24, 0:57 and 1:19 show the platform; 2:01 to 2:46 the hall and the gates | 2022 |
| V2 | Video "KLCC LRT Station to Suria KLCC and the Petronas Twin Towers \| Walking Guide" (Jalan Jalan MRT), `DcIbd3TcLXg`, 3:32 | date not noted |
| V3 | Video "KLCC LRT to Avenue K's Food City" (Jalan Jalan MRT), `ReTbA83BKS4`, and a walk of "JC's", `7lXqWlAnfNc` | dates not noted |
| V4 | Three videos of lifts: `rfRqSkSROPk` and `QaVDbiI31BI` (the lift to the platform), `DYYzv_FFr_4` (lifts towards the atrium of Avenue K) | dates not noted |
| SV | Google Street View: Persiaran KLCC (March 2021); the north front of Suria KLCC on Jalan Ampang and Persiaran Petronas (November 2018, July 2019, June 2024); a photo sphere of the park side (April 2018, taken December 2016) | as written |

The photos are not all new. Signs and adverts may have changed since.

## The station

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Two street stairs in front of Suria KLCC | OSM, P1 | Place and direction of both (they face each other). Open stairwell, no roof, walls of grey granite, steel rail in the middle and along the walls, small white plate with the red LRT sign, yellow and black strip at the top | The game puts an escalator beside the stairs (shared code); the photos show stairs only. The letters **A** and **B** are ours: no sign or page we found gives letters |
| Purple post of Suria KLCC near each stairs | P1 | Tall, purple, "Stesen KLCC" with an arrow | The text of the real post is small in the photo; ours is a guess for the lower line. Exact place: not known (beside the stairs) |
| Orange sign "Bas sahaja" | P1 | One at each stairs | Exact place and wording: not known |
| Palms near the stairs | P1 | Tall palms are in the photo | Where they stand: not known |
| Bus stops KLCC (Utara) and KLCC (Opp) | OSM | Place, name, turned to the road | Shape of the shelters is the shared one; line numbers: not known |
| Tunnel from the stairs to the station | OSM, OP (photo 14), V2 | The map line is 88.6 m from the foot of the stairs to the station. Ours: 93 m from the gates to the foot of the stairs. Beige stone floor, a light ceiling with lights along it (OP, photo 14) | OSM draws a diagonal. Halls are made of rectangles, so ours has two right-angle bends. The real walls are white with adverts (OP, photo 14); ours are plain light grey, no adverts. Width and height: not known (ours 7 m and 4 m) |
| Tunnel to Suria KLCC | OSM, V2 | From the landing under the two stairs 73 m straight south to the edge of Suria KLCC (ours: 73 m). A blue sign "Jalan Ampang" at a junction on the way (V2) | Width: not known |
| Mouth of the tunnel | OP (photo 14), P3 | A yellow frame with the exit sign hanging in it, in four lines of the real words ("Keluar ke / Exit to: Suria KLCC, KLCC Convention Centre, Hotel Mandarin Oriental, Menara Berkembar Petronas" and "Menara Maxis, Aquaria, Bas") with arrows ahead | Height of the frame and of the sign: by eye |
| End of the tunnel at Suria KLCC | P2, OP (photo 7) | Glass doors, warm light behind them, a plate "Suria KLCC" | OP photo 7 shows, at the Suria end, a wide stair with escalators under a blue sign "Stesen KLCC". Ours ends at glass doors: the mall behind is not built, so the way is a dead end. How the real tunnel joins the mall floor: not known |
| Paid hall and gates | V1, V2, V3, OP (photos 10, 12), P4 | After the escalators up from the platform both rows of gates lie straight ahead: Suria KLCC about 25 m ahead on the left, along a dark wall with posters, Avenue K about 20 m ahead on the right. The gates are teal. Square columns, tan below and grey above (P2, P3) | Size of the hall, number of gates (ours: two rows, each 11.5 m wide), places of the columns: not known; distances are by eye from the videos, good to about 5 m. Adverts left out |
| Free hall | V1, V2, V3, P2 | Ticket machines on the wall opposite the Suria gates, with a row of flags above. The tunnel mouth at its south end. The Avenue K entrance on the north side. Floor of pale stone with black strips (P2) | Number and place of the machines: not known |
| Customer service | OP | A counter near the gates with a wall of frosted glass bricks | Ours is a closed cabin of frosted glass between the two rows of gates; the real one is open at the counter. Its exact place: not known |
| Entrance of Avenue K | V1, V3, OP (photos 10, 12), P2 | About 8 m beyond the gates, on the north side: a cream wall with glass doors, the name in magenta neon ("AVENUE K / SHOPPING MALL") and a CU shop beside it | The real way goes on into the mall (lifts, escalators, the atrium with H&M). Here it ends at the shop front. Names of other shops: not known |
| Lifts | OP, V4, a video description, an article of 2010 | The operator lists "Escalator & Lift". Two lifts are known: one in the paid area down to the platform (its upper door opens on the paid hall, next to a stand with a map), one in the free area beside Avenue K, from the ground floor. A third kind, hydraulic lifts towards the atrium of Avenue K, is in V4 | **Not built.** The game has no lifts in a hall (shared code). Their places in our hall: not known. The article of 2010 also names a folded stair lift on the stairs to Suria: not known whether it is still there |
| Platform | Wiki, P2 (photo of 31 October 2021), V1 (frames 0:02 to 1:19), V2 | One island platform, two tracks, KJ1 Gombak to the left and KJ37 Putra Heights to the right (sign on the stairs). A flat pale ceiling with long lamps and small round ones; a floor of pale speckled granite with black bars let in, in staggered rows; screen doors with silver frames, dark glass and, below the glass and on the header, printed panels in teal, purple and green; square columns wrapped in teal, a tall white panel with red circles (what is not allowed) on their faces, a steel rail at the foot; black benches; escalators with teal sides; yellow tactile paving with a dotted pattern at the edge | Made like that with the shared keys `column`, `screens` and `escalator` (since 25 December 2026) and boards of our own (`safety`, `adTeal`, `adPurple`, `adGreen`: colours and dots only, no words and no signs of the sponsors, who change). **Differs:** the real columns carry sponsor wraps with logos (V1 0:57), ours are plain teal; the real sign "KJ1 Gombak / KJ37 Putra Heights" hangs over the stairs, ours hangs between the columns; the real stairs at the platform ends stand in the middle (P2), ours at the ends; the bars in our floor are rows of equal bars, the real ones are less regular; the dark slatted ceiling over the doors of the shared code is covered by pale strips from our file (see "Needed", number 2). Depth below the street: not known |
| Names and codes | Wiki, OSM | KLCC, KJ10, Kelana Jaya Line | |

## The buildings

| Building | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Avenue K | OSM (corners, 5 levels, 30 m in the map data), P5, P4 | The curved front along Jalan Ampang, silver panels on a dark podium with warm lit shops, the name on the canopy | Panel pattern, canopy and the place of the main door: not known exactly. Top and back: not looked up. The photo is old |
| Suria KLCC, Ampang side | SV (November 2018, July 2019, June 2024), OP (photo 13), OSM | A dark, nearly flat canopy of panels with long light slots on thick stainless steel columns, over the covered drive (the map roof is 20 × 25 m: ours is the same). A recessed portal with a grey wall, a plate "SURIA KLCC" and glass doors. A big LED screen above (about 40 m wide). The name with the purple wheel on the roof edge. The three Street View dates all show the same canopy | **The white sail on green columns of the 2008 photo is not what stands** since at least November 2018: not built. Heights are by eye, good to 1 to 2 m: underside 8.6 m, screen 12.5 to 21.2 m above the ground, wheel centre about 33 m. Places of the six columns: by eye. The pictures on the screen are made up (soft bands of colour). Not built: the purple directory post at the north-east corner; the shops beside the portal (Coach, Patek Philippe: the generic city draws shop fronts there) |
| Suria KLCC, park side | P5, SV (photo sphere April 2018) | The sand-coloured bands, the green glass block, the swirl and the name, the long glass awning at ground level, the lake side with the pool and the jets: like the photos | Nothing changed in this round |
| Petronas Twin Towers | game, SV (June 2024), photo sphere (April 2018), Wiki | Looked at by eye from Jalan Ampang (60 m east and 118 m north of the middle between the towers) and from the park. Outline, the setbacks, the sky bridge (two storeys at 171 m, real 170 m, levels 41 and 42), the steel and glass cladding rhythm, the plant floors, the night glow and the pinnacle (451.9 m, real 451.9 m) agree. The tan streaks by day are sun glints | Not checked: the exact floors of the setbacks, details of the lobby, the exact width of the bridge. Heavy tree cover hid the lower floors in Street View of June 2024. No changes made to `src/landmarks/petronas.js` |
| KL Convention Centre | P5, game | The wave roof with its steel struts, the glass walls and the brown stone base are there | Details of the roof shapes were not compared |
| KLCC Park and lake | P5, game | Lake, pool, paths, fountain jets | The light show of Lake Symphony: not built. Paths were not compared with the map |
| Menara Maxis and the other towers on Jalan Ampang | OSM | Shape and height come from the map | The shops on their ground floors are made up by the game (for example "Satay" on Menara Maxis). The real ones are lobbies. This is the generic city, not KLCC code. It needs a decision for the whole city |

## For the guide and the lesson

- The way in the game from the street: stairs A or B, down to the landing, 93 m through the tunnel to the free hall (the yellow
  frame with the exit sign is its mouth), the gates (Avenue K on the right, Suria KLCC on the left), the escalator down to the
  platform. The map line is 88.6 m, so the walk is right to within 5 m.
- The short way to Suria KLCC is straight south from the landing, 73 m, to the glass doors. Inside the mall nothing is built.
- On 25 December 2026 the guide walked from the platform out of the station for Suria KLCC (park side), Avenue K and Menara Maxis
  without a menu and without getting stuck. It leads out by stairs A in all three. There is no place inside the tunnel or the mall
  that the guide can go to.
- Fares and times stay as in `docs/travel-times.md`.

## What was checked, and what was not

Checked, 25 December 2026:

- The tests (`tests/klcc.test.js`, 10): both stairs, in and out, the length of the tunnel, the two rows of gates side by side, the
  walk from the top of the escalators to the door of Suria KLCC and to the shop front of Avenue K, the canopy and its columns.
  `npm test` 180 pass.
- The platform, third round, in the game on "high", "medium" and "lowest" (day 11:00 and night 21:00 on "medium" and "high", day
  on "lowest"), from the middle, from both ends and from below at the doors, against the photo P2 and the frames of V1. One test more
  (`tests/klcc.test.js`, 11 in all): the columns of the shared code stand where our panels are, the signs hang between them.
  `npm test` 375 pass.
- In the game on "medium", "high" and "lowest": the canopy from the street by day (11:00) and at night (21:00); the paid hall,
  the free hall and the tunnel to the door, mostly by day (the halls are lit the same at night).
- Street View, the videos and the page of the operator, as in the table of sources.

Not checked: a phone or an old device; `npm run check:devices`; a real floor plan (none found); the shape of the platform;
anything inside the malls. The colours of the platform are by eye from the photo and the frames. The wraps change with the
sponsors: the columns are light grey with a teal side in P2 (2021) and wrapped fully in teal in V1 (2022). Ours follow V1.

## Needed from the shared code

For the session that owns `src/transit/`:

1. **The circle of a station.** What people bump into is looked up in a circle round the station: `s.r` in `src/transit/stations.js`
   (made at lines 63 to 100, used at lines 248 and 465). It covers the stairs but not the rooms of a hall. The tunnel to Suria KLCC
   reaches 148 m from the middle of the station, the circle only 118 m, and people stopped 5 m before the door. For now
   `src/stations/hall.js` raises `s.r` when it builds the rooms. Better: make `s.r` from the plan where it is made.
2. **The platform look: done with the new keys** (`column`, `screens`, `escalator`). Two things are still open. (a) The ceiling over
   the screen doors is drawn in dark slats (`0x555a5f`, `KIND.louver`, the outer 16 % of the platform on each side, a step of
   0.25 m below the middle). At KLCC it is as pale as the rest (P2, V1). Now `src/stations/klcc.js` lays pale strips and a riser
   below them, 60 quads in pieces of 6 m, because the platform is curved. A key like `room.edge: colour | false` would remove
   this. (b) The columns stand at `range(-long, long, 9)`, that is in equal steps (4.3, 21.7, 30.3 and 39 m from the middle
   at KLCC), not every 9 m. A station that hangs boards between the columns has to copy the rule (`columns()` in `klcc.js`, tested).
   `room.build` could be given the list of places.
3. **Lifts.** A lift in a hall that takes people between the platform and a hall floor. The real ones: V4. Their places in
   our hall: not known.
4. **Places inside a hall as a goal.** "Avenue K" and "Suria KLCC door" are real goals for a tourist, but the guide only knows
   places on the street. An exit that leads into a mall (a floor of its own) would also let people walk on to the Avenue K atrium
   and to the Suria KLCC floor.
5. **Rooms that are not rectangles.** The real tunnel from the stairs runs diagonally (OSM, 88.6 m). A slanted room would remove
   the two bends of ours.

## To do

- Lifts: find their exact places in a video of the paid area and of the Avenue K side.
- The platform: columns with the sponsor wraps (real logos: not drawn, so plain teal for now); the sign "KJ1 Gombak / KJ37 Putra
  Heights" over the stairs instead of between the columns; the stairs in the middle of the platform (shared code, `escalator()`).
- Compare the Petronas Towers again when the trees are cut, or with a closer photo: the exact floors of the setbacks.
- The purple directory post at the north-east corner of Suria KLCC, and the shops beside its portal: look up and build, or decide
  with the owner about the generic shops.
