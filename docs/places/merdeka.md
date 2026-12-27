# Merdeka (KG17), Plaza Rakyat (AG8, SP8), 118 Mall and the stadiums

Looked up and built on 25 December 2026. **How:** text pages, OpenStreetMap (Overpass), photos on Wikimedia Commons (the
entrances A and B, the stadiums), and walk-through videos on YouTube, watched without sound (the station from the platform to the
exits, the walk to Plaza Rakyat, the walk from Plaza Rakyat to Pudu Sentral). Pictures were only looked at: nothing from them is in
the game, and names are written as plain letters. **Not done:** nothing was seen on the spot, and no Street View of the inside of the
station exists. Where a picture gives no answer, the code says "not known" and the part is plain or left out. Sources:
[Wikipedia Merdeka](https://en.wikipedia.org/wiki/Merdeka_MRT_station), [Wikipedia Plaza Rakyat](https://en.wikipedia.org/wiki/Plaza_Rakyat_LRT_station),
[Wikipedia Stadium Merdeka](https://en.wikipedia.org/wiki/Stadium_Merdeka), [Wikipedia Stadium Negara](https://en.wikipedia.org/wiki/Stadium_Negara),
[Malay Mail, 31 Aug 2024: the restoration of Stadium Merdeka](https://www.malaymail.com/news/malaysia/2024/08/31/how-stadium-merdeka-was-faithfully-restored-to-its-1957-look-behind-the-scenes-of-the-rm13m-project/148625),
[Commons: Stadium Merdeka](https://commons.wikimedia.org/wiki/Category:Stadium_Merdeka),
[Wikipedia: the states and territories](https://en.wikipedia.org/wiki/States_and_federal_territories_of_Malaysia) (the flags),
[mrt.com.my Merdeka](https://mrt.com.my/stations/Merdeka_Station.htm), [mrt.com.my Plaza Rakyat](https://mrt.com.my/lrt_ampang/Plaza_Rakyat.htm),
[Malay Mail, 28 Aug 2017](https://www.malaymail.com/news/malaysia/2017/08/28/new-merdeka-mrt-station-steeped-in-history/1452161),
[klia2.info Merdeka](https://www.klia2.info/?p=3121) (unofficial: it says the mall opened on 1 Nov 2026 and the tower was renamed in July 2026; not checked
against an official source), [klia2.info Plaza Rakyat](https://www.klia2.info/?p=364), [Commons: Merdeka MRT station](https://commons.wikimedia.org/wiki/Category:Merdeka_MRT_station).

Files: `src/stations/merdeka.js` (the station, 118 Mall, signs), and in `src/stations/merdeka/`: `hall.js` (the ticket hall), `entrances.js`
(the street entrances), `link.js` (the way on foot to the LRT), `negara.js`, `stadium.js`, `walkway.js`. Tests: `tests/merdeka-hall.test.js`,
`tests/plazarakyat-walk.test.js`, `tests/stations.test.js`.

## The MRT station

| Part | Source | Matches | Still differs / not known |
| --- | --- | --- | --- |
| Exits | all sources; OSM | **A** north and **B** south side of Jalan Hang Jebat, **D** up into 118 Mall. **C** is the 180 m paid link to Plaza Rakyat. The old data had a made-up C at Plaza Rakyat's bridge and no D. | D is really inside the mall (upper concourse B1). Here it is the mall's door on Jalan Hang Jebat (OSM "Hang Jebat Entrance", there on the corner of the front; here 5 m beside it, so that the door is in one wall). |
| Entrance A | Commons photo | A flat roof of steel on thin columns, a tall white post with the big letter A and the word "Pintu Entrance", stairs between dark walls, a bed of plants and dark glass behind. | The real roof is longer and a black block stands behind it. The name board on the front edge is added: the photo shows none there. |
| Entrance B | Commons photo | A hood of dark grey metal with a pale lit strip along its top edge and glass in it; the name board over the stairs; the post with the letter B; it stands beside the glass tower. | The real hood is folded to a point; here it is a box with a slanted front. The stone wall beside it is not built. The Maybank mark on the board is not drawn: the board says "Merdeka" and the code. |
| Entrance D | OSM; videos | A pale portal in the front of the mall, with the stairs inside the building; "118 MALL" over it, the name of the station, the way to the trains. | The inside of the mall at D: **not known**. |
| Ticket hall | videos, Commons photos, Wikipedia, Malay Mail | White wall panels, light grey stone floor, a dark ceiling with black beams and white light strips, black stone round the escalator wells, ticket machines, ticket gates under a white wall with 14 folded gold blades (the arms of the star of the Federation), white pillars with a black panel for each state (flag and name), small Jalur Gemilang flags on the glass round the wells, the **Rukun Negara wall** (buff stone, big raised words, "rukun negara 1970"), the **halftone flag** on glass at the end of the east hall. | The real station has **two** halls (B1 upper, unpaid, with the Rukun Negara wall; B2 lower, paid, with the gates); here it is one level with gates. The shape and sizes of the rooms are made up: only the places of the entrances and of the link are from the map. The number and the order of the pillars are **not known** (14 states, Johor first), the crests on the panels are not drawn (a gold ring stands for them), and the flags are simplified. The blades really hang over the escalators between B1 and B2; here they hang over the gate rows. Customer service, lift, toilets and shops: not built, **not known**. |
| Platform | videos | The shared look: black floor, white walls, silver ribbed ceiling, doors at the edge, green band. | The yellow stripes on the wall panels and the green sign: not built. |
| Link C (180 m) | all sources; videos; OSM | People walk it, behind the gates all the way: from the paid hall an escalator up, the passage along the line of the map with its bends, one long escalator up under the viaduct into the hall of the LRT, and back. Signs with the number of the line and an arrow at every corner. How it looks: see "The way on foot (Exit C)". Tests: `tests/plazarakyat-walk.test.js`. | The passage ends below the viaduct from the side; here it turns once more, because the hall of the LRT in the game has its free wall at the end. How the climb of 15 m is shared between the escalators: **not known**. |

## The LRT station and what is around it

| Part | Source | Matches | Still differs / not known |
| --- | --- | --- | --- |
| Plaza Rakyat exits | Wikipedia, klia2, mrt.com.my | One way out: the covered walkway to Pudu Sentral. The old data had two made-up exits. In the game it is exit A, 46.4 m north-west of the middle of the station (`u` -46.38 in `shared/stations.js`). It was at -48, where a column of the viaduct stands (at -48.8) beside the stairs, so nobody could walk in or out. Walked with the guide from both platforms to the street and back (`tests/ways-out.test.js`). | The place of the real exit on the street: from the old data, **not checked**. The station itself is the game's raised concrete one with the orange sign. Real: an old station with a concourse of cream round columns with bands, a dark ceiling with pipes, and a long escalator up to a side platform. The look of the concourse is on the way from the MRT (see "The way on foot (Exit C)"); the rest of the station is not built to match. |
| Walkway Plaza Rakyat to Pudu Sentral | videos (2024/25) | About 90 m of cover in three stretches: a closed corridor with corrugated sides (the video shows it under works), a long stretch of grey louvres with wire mesh and a white roof on trusses, and the last 30 m beside the car park ramp with a stainless railing and a ceiling of dark timber slats. | Its look after the repairs announced in 2024: **not known**. Heights, widths, the lengths of the stretches and all signs: **not known**. The map has the walkway as footways on the ground; here it is on the ground too (the real one is partly raised). |
| 118 Mall | OSM; klia2; Street View Jun 2024 | Name board on the front on Jalan Hang Jebat; the door at D. **A plain front on every wall of the block**, from the ground to 19.2 m (see "The fronts of 118 Mall and Pudu Sentral" below). | Real fronts: **not known**. Inside: skipped. |
| Merdeka 118 tower | OSM footprint (way 645604854, 678.9 m, 118 floors) | The model in `src/landmarks/merdeka118.js` has the OSM plan corners; its middle lies 4 m east and 7 m north of the OSM building middle. Height 679 m matches. | Not changed. It is now called "Menara Merdeka Maybank" (klia2, July 2026); the game shows both names, "Merdeka 118" first (owner, 27 December 2026), also on the stone sign at the tower. The glass was not compared with photos. |
| Stadium Negara | Commons pictures, OSM, Wikipedia | See the table below ("Stadiums"). | See below. |
| Stadium Merdeka | Commons pictures, OSM, Wikipedia | See the table below ("Stadiums"). | See below. |
| Pudu Sentral | OSM | Name board on its south front. **A plain front on every wall of its three blocks** (the main one, 138 m x 46 m, and two narrow ones at its west end), same as 118 Mall (see below). | Real front: **not looked up**, not known. |
| Tung Shin Hospital, Methodist boys' school, Victoria Institution | – | not built | Open. |

## The way on foot (Exit C)

From the paid hall of the MRT to the hall of the LRT, behind the gates all the way. Where it runs: `src/transit/walks/plazarakyat.js`. How it looks:
`src/stations/merdeka/link.js`. Looked up on 25 December 2026. What the pictures show (looked at only):

- Wikimedia Commons, [walkway to Plaza Rakyat 2](https://commons.wikimedia.org/wiki/File:SBK_Line_Merdeka_Station_Walkway_to_Plaza_Rakyat_2.jpg) (18 Jul 2017,
  towards the MRT): glossy white wall panels, black skirting, large light grey granite tiles, a dark ribbed strip for blind people, a dark ceiling with strips
  of light across, a skylight along one side with a saw-tooth edge, the travelator behind.
- Commons, [walkway to Plaza Rakyat 3](https://commons.wikimedia.org/wiki/File:SBK_Line_Merdeka_Station_Walkway_to_Plaza_Rakyat_3.jpg) (date not read): the
  same; the dark line turns at a corner; a dark sign "Plaza Rakyat" hangs from the ceiling.
- Commons, [the travelator](https://commons.wikimedia.org/wiki/File:Merdeka_MRT_Station_travelator_%28211106%29.jpg) (6 Nov 2021, towards Plaza Rakyat): at
  the right wall, glass balustrades with black handrails and round ends on a steel base, a dark ribbed belt; a thin dark joint in the wall panels about 2 m
  up; the skylight along the left side.
- Commons, [the entrance from the MRT](https://commons.wikimedia.org/wiki/File:Plaza_Rakyat_LRT_Station_entrance_from_MRT_%28211106%29.jpg) (6 Nov 2021, by
  *angys*, CC BY-SA 4.0): a white frame with a dark board, "Plaza Rakyat" at the left, the badges AG8 and SP8 at the right, a white strip below with "LRT
  Laluan Ampang · Sri Petaling"; beyond it the line in the floor is yellow.
- Commons, [the old concourse](https://commons.wikimedia.org/wiki/File:Plaza_Rakyat_LRT_Station_concourse_%28211106%29.jpg) (6 Nov 2021): slender cream
  round columns with darker bands, a grey-brown floor with a yellow line, a dark ceiling with a flat recess in the middle, strip lights along its edges and
  round lamps, cream walls.
- [klia2.info](https://www.klia2.info/rail/rapidkl-lrt/ampang-line/plaza-rakyat/): 180 m, covered, air-conditioned, lit by skylights; it starts one level
  below the fare gates of the LRT.
  [Wikipedia Merdeka](https://en.wikipedia.org/wiki/Merdeka_MRT_station): a 180 m paid link with an escalator and a travelator.

| Part | Source | Matches | Still differs / not known |
| --- | --- | --- | --- |
| Corridor (`landing`, `passage`, `bend`) | Commons photos; videos | White panels, black skirting, a thin joint line 2 m up, light granite, a black line for blind people left of the middle and round the bends, a grey ceiling with strips of light across. | A flat grey strip along the middle of the ceiling covers the usual lamps; the photos have none. The tiles are the game's 0.6 m ones, the real ones are larger. The line is flat, without ribs. Doors, maps and posters on the walls: **not known**. |
| Travelator (in the `passage`) | Commons photo 6 Nov 2021; videos | One, at the right wall, 64 m long, 1.1 m between its handrails: a dark belt with light stripes, steel comb plates with yellow teeth, glass balustrades on steel bases, black handrails with round ends. | It does not move anybody. Its real length and where it begins: **not known**. In the game it begins 24 m into the passage, well clear of the corner. |
| Skylight | Commons photos; klia2.info | 28 m along the left side of the passage: glowing panels between thin beams with a saw-tooth edge, lighting the wall below. | Its real length and place: **not known**. No hole in the street above; it shines by night too. |
| Portal | Commons photo 6 Nov 2021 | A white frame with the board: name, AG8 and SP8, the white strip. 4.1 m wide and 2.65 m high inside. | Its place along the way is estimated. The map and notices beside it: not built. |
| Old concourse (`under the viaduct`, `end`) | Commons photo 6 Nov 2021; videos | Cream walls and half-round columns with brown bands about every 5.5 m, a darker floor with a yellow line, a dark ceiling with a flat middle, strips of light along its edges, round lamps and pipes. | The real one is a wide hall; here the way keeps its width and the columns stand against the walls. The colours of the pipes: **not known** (grey here). |
| Long escalator | no picture from outside | Pale panels and windows, a grey roof, a concrete plinth where it comes out of the ground. | What the real one looks like from outside: **not known**. |

About 2,000 triangles, 560 on weak devices. Looked at in the game on "high" by day and by night, every piece in both directions, and on "lowest".

## Stadiums

Both stadiums were made by helper sessions from pictures and the map; I looked at them in the game, by day and by night.

| Part | Source | Matches | Still differs / not known |
| --- | --- | --- | --- |
| Stadium Negara, outside | Commons and news pictures (aerial June 2024, the front about 2018, the east side, the view from exit B); OSM outlines (a ring of 26 corners and a curved front block) | The round hall with a shallow dome of grey metal sheets in rows, a drum of golden timber slats under it, a flat concrete ring roof, steel struts leaning against the drum, and in front the curved block with its long canopy, red plates with the white letters "STADIUM NEGARA", dark windows with brass gates, white screens of triangle blocks at both ends, pink feet. Lit canopy and glowing letters at night. | **All heights are estimated** (the map says 7.8 m for the ring and 9.9 m for the front; the dome rise is 14 m). The struts may be props of the repair work of 2024 (not known). The back, the inside, the stone wall and the slope in front, the small text on the canopy, scaffolding and cranes: not built. |
| Stadium Merdeka | Wikipedia (25 000 seats, 14 tunnels, covered stand, four floodlight towers, reopened on 17 Aug 2024); Malay Mail 31 Aug 2024; OSM (outline, pitch, track and the grandstand, way 131746462); Commons pictures of Sep 2024 and Aug 2026; the satellite picture of 2026 | An oval wall with 14 dark openings. **West side: the grandstand** with 14 scalloped shell-roof units on dark columns over the upper tier, the name "STADIUM MERDEKA" on the back of the roof, and behind it a foyer of two floors with dark windows and a red and white striped awning (the colours restored in 2024). **East, north and south: open terraces**, as restored in 2024 (the upper tiers of 1986 and 1989 are gone), with the old scoreboard on the east. Four tall floodlight masts, grey-blue seats, a green striped pitch with the standard white lines and a blue eight-lane track. About 4600 triangles (2000 on weak devices). | The pitch sits 6 m east of the middle of the outline (taken from the pitch and the track of OSM, which lie within 3 m of it). The heights of the stands, the roof (front edge 9.9 m, back 11.2 m over the pitch, from photographs), the masts (40 m); the span of the roof; the places of the masts and of the openings; the seat colours; the doors and windows of the foyer: **not known**. The ground on the west side is 5 to 8 m lower than the deck of the pitch and the map cannot cut into it, so the back of the grandstand and the wall of the stands stand taller there than on the photographs; the wall is about 15 m high at the south-west corner (job for the shared code, see the handover). The sign is white letters on a red plate (the real letters are red and stand free). Stairs, royal box, timber seats, railings, flags, turnstiles, the hall inside the grandstand, text: not built. |

### What stands on the west side of Stadium Merdeka

The first version put the shell roof on the east side and left a block of the map standing on the west side, which I took for an office. **That was
wrong.** The block is the **grandstand**, the covered stand with the shell roof. Looked up on 25 December 2026:

- OpenStreetMap: way 131746462, tags `building=grandstand` and `layer=1` only, 94 m x 31 m, on the west side of the pitch. The map gives no height for it, so the
  23.8 m and the six floors of flats with shops, which the city drew there, come from the map build, not from OpenStreetMap.
- Malay Mail, 31 August 2024 (the restoration): the caption of a photograph names the grandstand on the western side, where the closed-up spaces under the shell
  roof were taken out; the text says the awning colour of the first floor was brought back.
- Wikipedia: the stadium has a covered stand and some of the biggest cantilever shell roofs in the world. The upper tiers that came later (1986 by Wikipedia,
  1989 by Malay Mail) were on the north, east and south terraces, not in the west; Malay Mail says the restoration of 2024 took them out.
- The satellite picture of 2026 (looked at only): a grid of roof units on the west side, open terraces on the east.
- Commons photographs of September 2024 and August 2026 (looked at only): the roof of 14 units with a wavy front edge and dark columns, the name in red on the
  back of the roof, and from the back a red and white awning on the first floor with a row of arches above it.

What was built: the map block is hidden (`hide` in `shared/stations.js`), the wall of the stands runs straight at the back of the stands in the west and is
closed, the roof is over the west stands from one end of the grandstand to the other, the east side is an open terrace with the scoreboard, and the back of
the grandstand is a foyer in the shape of the corners of the map (the wings 7.5 m and 8 m, the middle 11.7 m behind the wall). The heights are estimated from
the photographs: the front edge of the roof 9.9 m, the back 11.2 m over the pitch. The wall of the stands in the west runs straight, 69 m from the middle of the
pitch; the map has it 66 m to 71 m away, so the corners at its two ends move by up to 2.6 m.

## The fronts of 118 Mall and Pudu Sentral

The city paints made-up shops on the long walls of every block of the style "mall" and of the shophouse style: shop fronts on the ground floor, name signs
and giant posters (up to 18.7 m over the floor on the blocks of the style "mall"), with names such as "HARDWARE KIM SENG", "NASI LEMAK WANGI", "TEH TARIK HOUSE"
or "LAKSA & MEE KARI". They came out on the walls of a real mall (seen from the street in front of door D) and of the bus terminal Pudu Sentral. The rule is: no
made-up shop names on real malls and other well-known buildings. So all walls of these blocks are covered (`plainFront()` in `src/stations/merdeka.js`, with `clad()`
from `src/stations/parts.js`): a stone-grey plinth 0.9 m high, then pale panels in two tones, 4.8 m wide, up to 19.2 m over the floor. Above that the plain upper
wall of the map stays; it has no shop art. Ordinary shophouses along the streets keep the made-up shops of the city, towers have none (`docs/handover/README.md`).

- Known: the plans (OpenStreetMap, nine corners for 118 Mall; the blocks of Pudu Sentral are the map's: 137.8 m x 46.3 m, 27.7 m high) and the names. The real
  heights are **not known**.
- Not known: the real fronts. Street View of Jun 2024 (the newest there is) shows 118 Mall still under building work, behind green hoardings and scaffolding; it
  opened on 1 Nov 2026 (klia2, not checked against an official source). Pudu Sentral was not looked up. So the panels are a plain stand-in, not a copy.
- Looked at in the game on "lowest": 118 Mall from door D by day and by night and from the street on the west side; Pudu Sentral from the south and the south-east,
  by day and by night.
- Central Market (Pasar Seni) had the same fault on its south, west and north walls: see [pasarseni.md](pasarseni.md).

## Blender

No shape here comes from Blender: all is made in code. A list of shapes that could be made with it later, with sizes and sources, is in `docs/handover/pasarseni.md`.

## For the guide and the tests

- The guide counts a place as free only when a person (0.35 m to each side) can walk to it: `plan.body` in `src/stations/hall.js`. Without it the guide
  pointed through gaps between ticket gates that nobody fits through at an angle, and flipped between two targets.
- `tests/merdeka-hall.test.js` walks the player from every street exit to the platform and back, and from the platform to Plaza Rakyat. The way between the two
  stations with its signs is checked in `tests/plazarakyat-walk.test.js`.
