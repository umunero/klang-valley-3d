# Dang Wangi and Bukit Nanas: what matches the real place

Files (they grow while this is built): `src/stations/dangwangi.js` and `src/stations/dangwangi/` (KJ12), `src/stations/bukitnanas.js`
(MR8), `src/transit/walks/dangwangi.js` (the way between them), their entries in `SITES` in `shared/stations.js`, and the tests
`tests/dangwangi*.test.js`. What was built and what is open: [docs/handover/dangwangi.md](../handover/dangwangi.md).

**How this was checked.** Looked up on 25 December 2026.
- Text pages: Wikipedia (Dang Wangi LRT station, Bukit Nanas station, Bukit Nanas), mrt.com.my (both stations), klia2.info (Bukit Nanas),
  two travel pages on KL Tower (kuala-lumpur-tower.com, redBus) and a search of the official KL Tower page (its own page answered
  "403", so only the search summary was read).
- OpenStreetMap (Overpass), for every footway, stair, bridge, gate, bus stop and name between the two stations and up to the tower.
- Street View (road views Apr 2024, Jun 2024, Aug 2025, Sep 2018), in one Chrome tab. Nothing was saved or copied: no picture, logo or
  sound is in the game or the repository.
- Three video walks, watched as small contact sheets, without sound: Landscapetuber (monorail to LRT, about 2023), Timmy Do Minh
  (LRT to monorail, evening, December 2025), The Merdeka Traveller (monorail to LRT in rain, July 2026).
- Where no picture or page says something, it is "not known".

## What the real place is

**Dang Wangi (KJ12)**, Kelana Jaya Line, opened 1 June 1999. Below ground, one island platform with platform doors.
- East entrance, on Jalan Ampang: from the street a driveway and a passage go to two long escalator runs down to the hall (the
  Centrix tower was being built on top of it in 2024 and 2025: green netting, blue hoardings, "coming soon" boards). The hall has
  beige walls, a pale floor, a dark slat ceiling with spot lights, grey flap gates with red marks and a customer service booth.
  Next to the entrance: a brick-paved forecourt, a bus shelter, and the foot of a steel footbridge (white and steel truss rails,
  tan tile steps, a roof over the deck) that crosses Jalan Ampang. Its far end has an escalator under a curved roof.
- West exit, toward Jalan Raja Abdullah: OpenStreetMap has one entrance node there, with 15 steps and a covered steel footbridge
  over the river channel (corrugated roof, blue rails, seen Aug 2025). The Street View of Aug 2025 shows people using it.
  Not known: whether it is open at night, and whether it has its own gates.
- No passage to the monorail. Wikipedia and mrt.com.my say so too: one taps out, walks, and pays a new fare.

**Bukit Nanas (MR8)**, KL Monorail, opened 31 August 2003, first called P. Ramlee. Raised, two side platforms, built over
Jalan Sultan Ismail just east of the junction with Jalan Ampang.
- Platforms: red and cream slanted posts, a tin roof, yellow "Semasa di Platform" notices. The soffit under the station is
  concrete, rusty orange. Two stair and lift blocks with sloped roofs on the street sides. Teal glass and teal roofs on the stairs.
- Concourse one level up from the street: gates, ticket machines, a glass and teal enclosure, the station control room.
- West stair (OpenStreetMap entrance A, at the foot of the long stair): a long open stair with an escalator beside it, under a
  curved clear teal roof on steel posts. It leads to the raised walkway toward Dang Wangi.
- East side: a covered bridge leads from the station over to Menara Bangkok Bank at Berjaya Central Park (OpenStreetMap: "Direct Link
  Bridge", 24 by 15 m, 2 levels). Entrances B and C of OpenStreetMap are on that side. The pages disagree on the entrance letters:
  mrt.com.my says A (Jalan Sultan Ismail and Jalan Ampang junction), B (Jalan Sultan Ismail and the walkway to Dang Wangi), D
  (Jalan Ampang) and a lift; OpenStreetMap says A, B, C. The game keeps the OpenStreetMap places and letters.
- Taxi lay-by at (-732, 198), a bus stop "Stesen Monorel Bukit Nanas", the KL Tower seen over the trees to the south-west.

**The way between them** (337 m between the stations, two single fares, about 5 minutes in the videos).
1. From Dang Wangi east: up the escalators, out along the driveway, and then either
   - over the footbridge to the south side of Jalan Ampang, or
   - along the north side of the road to the junction and across the lights to the Bukit Nanas east stair.
2. South side: a covered walkway with steel posts and clear and teal roof panels, tan tile with a yellow guide strip, a planter strip
   beside the road, the forest slope on the other side. Roughly half way is the brick forecourt and the guard booth of the Forest
   Eco Park gate (OpenStreetMap: a gate, "Gate 1", and a note that the park was closed there in August 2025).
3. At the end the raised level steel walkway (grey X-braced railings, grey tile floor, partly roofed with clear teal panels) and
   the long open stair up into the west side of Bukit Nanas.
So the gate of the game's old "exit B" of Dang Wangi at (-780, 183) is really the foot of the west stair of Bukit Nanas. It is
not a Dang Wangi exit: the map script had put Bukit Nanas' OpenStreetMap entrance there by mistake.

**To KL Tower.** The official page says: a free shuttle runs about every 15 minutes (9:00 to 18:00) from the main gate to the
lobby. Lonely Planet: the gate is on Jalan Puncak, and one can also walk up through the Forest Eco Park. Looked up again on
26 December 2026 with the walking network of OpenStreetMap (footways, cycleways, steps and the road Jalan Puncak; the shortest way
found by a script, with the map origin of the game from `shared/geo.js`):
- From the foot of the stair of exit C of Bukit Nanas to the foot of the stairs of the tower: **about 1,000 m** (1,006 m). A footway
  beside Jalan Sultan Ismail and the cycleway beside Jalan P. Ramlee lead to a corner at (-440, 415) after 360 m. A cycleway then
  runs south-west to the foot of Jalan Puncak after 690 m (the car park "Parking KL Tower" lies 60 m further south). The last 316 m
  are Jalan Puncak with its steps, and a footway west along the south side of the hill. Travel pages say 10 to 15 minutes; the climb
  is in the last third.
- From Dang Wangi it is the same, plus the way between the stations (410 m in the game).
- The old trail from the Jalan Ampang gate (Denai Shorea, 75 steps) is closed: OpenStreetMap notes "no entry to the park (as of
  24.08.2025)". The Forest Eco Park (RM 40 for foreigners) has its entrance at Jalan Raja Chulan, far to the south. So the game
  does not send anybody through the park.
- The footway of the map does not end at the stairs of the tower: from (-857, 605) it loops about 200 m further west before it
  joins the service road, and the platform of the tower has a railing there. The game goes straight on for the last 17 m to the foot
  of the stairs at (-862.6, 588). That short way is ours: no picture was looked at for it. The tower has its main door on the
  south-east side, facing 163 degrees (see `src/landmarks/kltower.js`), up one flight of stairs.
- The first notes of 25 December said "about 900 m, then about 1 km up the road". That was a guess from the car park and the
  shuttle road; the network gives the figures above, and the signs in the game use them.

## Not known

- The exact number and form of the Dang Wangi hall's gates, and whether the west exit has gates of its own.
- The real exit letters of Bukit Nanas (see above).
- The exact place of the shuttle stop at the foot of Jalan Puncak. The map has the car park only.
- What the Centrix building looks like finished (it was under construction in all the pictures). The game shows it as under
  construction, as in 2025. Property listings say 47 storeys and completion in 2027 (marketing pages, not checked against the
  developer or any official record): the game does not claim a height, its netted block of 50 m is a guess.
- Whether the steps on the way to KL Tower (at (-703, 612) and (-569, 657)) and the cycleway are lit and open at night.
- How far up the Renaissance hotel and Menara Bangkok Bank carry their names. The game puts the name boards 30 to 32 m up, on the
  faces that look at the street; no picture was checked for them.

## Matches and differences

Everything below is for the game as built on 26 December 2026. "Matches" means: after the source named, a person who knows the
place would say the same. The sources are those at the top.

### Dang Wangi (KJ12)

| What | In the game | In the real place | |
| --- | --- | --- | --- |
| Where | Below Jalan Ampang, one island platform with platform doors, the look of the Kelana Jaya Line (pink band, grey) | Below Jalan Ampang, one island platform with platform doors (Wikipedia, mrt.com.my, videos) | matches |
| Exit A, east, Jalan Ampang | A glass entrance with a grey canopy over the stairs, the name board of the station, the pillar "A", yellow guide strip, a signpost, a bus stop "LRT Dang Wangi" | At the same place (OpenStreetMap). The real one is an escalator house at the head of the long escalators, at the foot of the footbridge (videos) | place matches, form differs |
| Exit B, west | A glass entrance with the pillar "B", at the OpenStreetMap node toward Jalan Raja Abdullah | One entrance with 15 steps and a covered steel footbridge over the river channel (OpenStreetMap, Street View Aug 2025). The game has the glass entrance only, not the bridge | place matches, bridge not built |
| Ticket hall | Beige walls, pale floor, dark slat ceiling, a row of gates at each end, a short arm to each exit | Beige walls, pale floor, dark slat ceiling, grey flap gates, a service booth (videos). Size, gate count and booth place not known | look matches, size not known |
| Way to the monorail | Out through the gates, a passage of 26 m, 34 m of long escalators up (21 m of height), a glazed forecourt on Jalan Ampang | A passage and two long escalator runs (videos). The forecourt is a brick-paved open court | partly: the court is a glazed hall here |
| Centrix | A building site: blue hoardings on three sides, a netted block of 50 m with a dark band at each floor, a name board, a gap in the fence where the escalators come up | A tower being built on top of the station, green netting, blue hoardings, "coming soon" boards (Street View 2024, 2025, OpenStreetMap: building=construction) | matches in kind; the height of the netting is a guess |
| Streets | Houses of the map, two signposts (Bukit Nanas monorail, KL Tower, LRT Dang Wangi, Jalan Raja Abdullah), yellow guide strips, bus stops | Yellow guide strips on the footways and a bus stop at the station (OpenStreetMap, Street View) | matches; the signposts are ours (see below) |

### The way between the stations

| What | In the game | In the real place | |
| --- | --- | --- | --- |
| Length | 410 m from the passage in the hall to the doors of the Bukit Nanas hall | 337 m between the stations by air; about 5 minutes in the videos | similar |
| Footbridge over Jalan Ampang | A closed glazed tube, white, with a roof, 8 m over the road, 38 m long; a flight of stairs up to it from the forecourt (on columns, with a dark closed underside) | Open steel truss rails with a roof over the deck; escalator under a curved roof at the far end (videos, Street View) | place and height match, sides differ |
| Covered walkway, south side | A closed tube with a band of windows, tan tile floor with a yellow strip, grey posts, teal roof, about 215 m, two levels with a short flight of steps | Steel posts, clear and teal roof panels, tan tile, a yellow strip, a planter beside the road, the forest slope on the other side; it follows the ground | look matches; it is closed here, and the real walkway is open to the road at the sides |
| Last stair into Bukit Nanas | 15.6 m long, 9.7 m up, covered, with an escalator beside it | Longer and flatter, open, with an escalator beside it, under a curved clear teal roof (OpenStreetMap: entrance A at the foot, videos) | differs: shorter and steeper |
| The gate of the Forest Eco Park | Not built | A brick forecourt and a guard booth half way (OpenStreetMap, videos) | not built |

### Bukit Nanas (MR8)

| What | In the game | In the real place | |
| --- | --- | --- | --- |
| Station | The raised monorail station with teal glass and teal roofs (the look of the line), a concourse with gates, two side platforms | Raised, two side platforms, over Jalan Sultan Ismail; teal glass and roofs on the stairs; red and cream posts on the platforms (videos, mrt.com.my) | stairs and roofs match; the platforms are the look of the line, not compared with the real posts |
| Exit A (OpenStreetMap letters) | The long west stair at the end of the walk | The foot of the long west stair, in the street | matches |
| Exit C | The stair block of the line's look (teal glass and roof) on the east side; the first signpost of the way to KL Tower stands at its foot | The stair block at the bridge to Menara Bangkok Bank (OpenStreetMap) | place matches, the letters of other pages differ |
| Exit B | Not built (it would shut the way to the stair of the second platform) | A stair block on the north-east side (OpenStreetMap) | not built |
| Covered bridge to Berjaya Central Park | A door in the hall with a board; the bridge is the map's | "Direct Link Bridge" to Menara Bangkok Bank (OpenStreetMap) | door place approximate |
| Towers | Names on Menara Bangkok Bank (west face, 32 m up) and on the Renaissance hotel (south face, 30 m up); the shapes are those of the map | The two towers beside the station | shapes match the map; the height of the names is a guess |
| Bus stop, taxi lay-by | A bus stop "Stesen Monorel Bukit Nanas" with a shelter; no taxi lay-by | A bus stop at (-766, 195) and a taxi lay-by at (-732, 198) (OpenStreetMap) | bus stop matches, lay-by not built |

### The way to KL Tower

| What | In the game | In the real place | |
| --- | --- | --- | --- |
| Route | 10 signposts from the foot of the stair of exit C to the foot of the stairs of the tower, 1,006 m: "KL Tower · 900 m" and "Bukit Nanas · 100 m" at the second post, and so on, brown boards. Weak devices keep four of them | Footway, cycleway, steps and Jalan Puncak (OpenStreetMap); the free shuttle on Jalan Puncak (official page) | the way matches the map; the signs are ours, nobody checked what is posted |
| Walked in the game | From the foot of the stair to the porch of the tower by a script that steers along the posts: no wall stopped it. No test keeps it so | | |
| Shuttle bus | Not built | Free, every 15 minutes, 9:00 to 18:00 | not built |

The signposts on this way are ours: they are there so that somebody who has not been there finds the way. They stand 1.5 m to
the right of the footway and use the brown that road signs in Malaysia have for places to visit (not checked on this way).

## Where to go on (26 December 2026: the place rests, because of issue 61)

Branch `place-dang-wangi`, last code commit `02b41ab`. What is built and what is missing: [docs/handover/dangwangi.md](../handover/dangwangi.md). The sources I still wanted to look at:

1. **The name signs on the two towers** (Menara Bangkok Bank, Renaissance Kuala Lumpur Hotel): where they are, how high, which colours. Street View from Jalan Sultan Ismail and Jalan Ampang. Now they are guesses (32 m and 30 m up).
2. **The last part of the way to KL Tower**, on Street View or in a video: the steps on Jalan Puncak (near (-703, 612) and (-569, 657)), the 17 m between the end of the map's footway and the foot of the tower stairs
   ((-862.6, 588)), the shuttle stop at the foot of Jalan Puncak, and whether the way is lit and open at night.
3. **The hall of Dang Wangi:** size, number of gates, place of the booth (the official Rapid KL page for the station, more videos from inside), and whether the west exit has gates of its own.
4. **Exit B of Dang Wangi:** the covered steel bridge over the river channel (Street View of August 2025), and whether it is open at night.
5. **Bukit Nanas:** the real exit letters (mrt.com.my says A, B, D, OpenStreetMap says A, B, C), the red and cream posts of the platforms against the look of the line, and the taxi lay-by.
6. **The Centrix site:** how far it has come (Street View newer than August 2025, the developer's page). **The Forest Eco Park gate** (brick forecourt, guard booth) half way along the walkway.
7. **The open sides** of the footbridge and the covered walkway, the escalator house of exit A, and the curved roofs (Blender candidates, see the handover).

**Next step:** merge `main`, run the tests and the build through `check-results/tools/queue.sh tests ...`, then take the list above from the top.
