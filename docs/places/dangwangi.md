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
lobby. Lonely Planet: the gate is on Jalan Puncak, and one can also walk up through the Forest Eco Park. The OpenStreetMap map shows
the real routes:
- Bukit Nanas to the foot of Jalan Puncak: about 900 m on foot (footway along Jalan Sultan Ismail, then the cycleway beside
  Jalan P. Ramlee). "Parking KL Tower" lies at (-608, 730), at the foot of Jalan Puncak. Travel pages say 10 to 15 minutes.
- Up Jalan Puncak to the tower door: about 1 km, steep, with the shuttle on it.
- The old trail from the Jalan Ampang gate (Denai Shorea, 75 steps) is closed: OpenStreetMap notes "no entry to the park (as of
  24.08.2025)". The Forest Eco Park (RM 40 for foreigners) has its entrance at Jalan Raja Chulan, far to the south.
- From Dang Wangi it is the same, 337 m longer.
The tower has its main door on the south-east side, facing 163 degrees (see `src/landmarks/kltower.js`).

## Not known

- The exact number and form of the Dang Wangi hall's gates, and whether the west exit has gates of its own.
- The real exit letters of Bukit Nanas (see above).
- The exact place of the shuttle stop at the foot of Jalan Puncak. The map has the car park only.
- What the Centrix building looks like finished (it was under construction in all the pictures). The game shows it as under
  construction, as in 2025.

## Matches and differences

(Filled in while it is built. See the table below at the end of each round.)
