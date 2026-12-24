# Merdeka (KG17), Plaza Rakyat (AG8, SP8), 118 Mall and the stadiums

Looked up and built on 25 December 2026. **How:** text pages, OpenStreetMap (Overpass), photos on Wikimedia Commons (the
entrances A and B, the stadiums), and walk-through videos on YouTube, watched without sound (the station from the platform to the
exits, the walk to Plaza Rakyat, the walk from Plaza Rakyat to Pudu Sentral). Pictures were only looked at: nothing from them is in
the game, and names are written as plain letters. **Not done:** nothing was seen on the spot, and no Street View of the inside of the
station exists. Where a picture gives no answer, the code says "not known" and the part is plain or left out. Sources:
[Wikipedia Merdeka](https://en.wikipedia.org/wiki/Merdeka_MRT_station), [Wikipedia Plaza Rakyat](https://en.wikipedia.org/wiki/Plaza_Rakyat_LRT_station),
[Wikipedia Stadium Merdeka](https://en.wikipedia.org/wiki/Stadium_Merdeka), [Wikipedia Stadium Negara](https://en.wikipedia.org/wiki/Stadium_Negara),
[Wikipedia: the states and territories](https://en.wikipedia.org/wiki/States_and_federal_territories_of_Malaysia) (the flags),
[mrt.com.my Merdeka](https://mrt.com.my/stations/Merdeka_Station.htm), [mrt.com.my Plaza Rakyat](https://mrt.com.my/lrt_ampang/Plaza_Rakyat.htm),
[Malay Mail, 28 Aug 2017](https://www.malaymail.com/news/malaysia/2017/08/28/new-merdeka-mrt-station-steeped-in-history/1452161),
[klia2.info Merdeka](https://www.klia2.info/?p=3121) (unofficial: it says the mall opened on 1 Nov 2026 and the tower was renamed in July 2026; not checked
against an official source), [klia2.info Plaza Rakyat](https://www.klia2.info/?p=364), [Commons: Merdeka MRT station](https://commons.wikimedia.org/wiki/Category:Merdeka_MRT_station).

Files: `src/stations/merdeka.js` (the station, 118 Mall, signs), and in `src/stations/merdeka/`: `hall.js` (the ticket hall), `entrances.js`
(the street entrances), `negara.js`, `stadium.js`, `walkway.js`. Tests: `tests/merdeka-hall.test.js`, `tests/stations.test.js`.

## The MRT station

| Part | Source | Matches | Still differs / not known |
| --- | --- | --- | --- |
| Exits | all sources; OSM | **A** north and **B** south side of Jalan Hang Jebat, **D** up into 118 Mall. **C** is the 180 m paid link to Plaza Rakyat. The old data had a made-up C at Plaza Rakyat's bridge and no D. | D is really inside the mall (upper concourse B1). Here it is the mall's door on Jalan Hang Jebat (OSM "Hang Jebat Entrance"). |
| Entrance A | Commons photo | A flat roof of steel on thin columns, a tall white post with the big letter A and the word "Pintu Entrance", stairs between dark walls, a bed of plants and dark glass behind. | The real roof is longer and a black block stands behind it. The name board on the front edge is added: the photo shows none there. |
| Entrance B | Commons photo | A hood of dark grey metal with a pale lit strip along its top edge and glass in it; the name board over the stairs; the post with the letter B; it stands beside the glass tower. | The real hood is folded to a point; here it is a box with a slanted front. The stone wall beside it is not built. The Maybank mark on the board is not drawn: the board says "Merdeka" and the code. |
| Entrance D | OSM; videos | A pale portal with a flat roof and glass sides, "118 MALL" along its front, the name of the station, the way to the trains. | The inside of the mall at D: **not known**. |
| Ticket hall | videos, Commons photos, Wikipedia, Malay Mail | White wall panels, light grey stone floor, a dark ceiling with black beams and white light strips, black stone round the escalator wells, ticket machines, ticket gates under a white wall with 14 folded gold blades (the arms of the star of the Federation), white pillars with a black panel for each state (flag and name), small Jalur Gemilang flags on the glass round the wells, the **Rukun Negara wall** (buff stone, big raised words, "rukun negara 1970"), the **halftone flag** on glass at the end of the east hall. | The real station has **two** halls (B1 upper, unpaid, with the Rukun Negara wall; B2 lower, paid, with the gates); here it is one level with gates. The shape and sizes of the rooms are made up: only the places of the entrances and of the link are from the map. The number and the order of the pillars are **not known** (14 states, Johor first), the crests on the panels are not drawn (a gold ring stands for them), and the flags are simplified. The blades really hang over the escalators between B1 and B2; here they hang over the gate rows. Customer service, lift, toilets and shops: not built, **not known**. |
| Platform | videos | The shared look: black floor, white walls, silver ribbed ceiling, doors at the edge, green band. | The yellow stripes on the wall panels and the green sign: not built. |
| Link C (180 m) | all sources; videos; OSM | Stairs at the end of the paid hall, board "Pintu C: Plaza Rakyat LRT"; choosing C or "change to Plaza Rakyat" takes the player to the other station. | **Not walkable.** See `docs/handover/pasarseni.md`, "For session C". |

## The LRT station and what is around it

| Part | Source | Matches | Still differs / not known |
| --- | --- | --- | --- |
| Plaza Rakyat exits | Wikipedia, klia2, mrt.com.my | One way out: the covered walkway to Pudu Sentral. The old data had two made-up exits. | The station itself is the game's raised concrete one with the orange sign. Real: an old station with a concourse of cream round columns with bands, a dark ceiling with pipes, and a long escalator up to a side platform. Not built. |
| Walkway Plaza Rakyat to Pudu Sentral | videos (2024/25) | About 90 m of cover in three stretches: a closed corridor with corrugated sides (the video shows it under works), a long stretch of grey louvres with wire mesh and a white roof on trusses, and the last 30 m beside the car park ramp with a stainless railing and a ceiling of dark timber slats. | Its look after the repairs announced in 2024: **not known**. Heights, widths, the lengths of the stretches and all signs: **not known**. The map has the walkway as footways on the ground; here it is on the ground too (the real one is partly raised). |
| 118 Mall | OSM; klia2 | Name board on the front on Jalan Hang Jebat; the door at D. | Real fronts: **not known**; the map's made-up shop fronts remain. Inside: skipped. |
| Merdeka 118 tower | OSM footprint (way 645604854, 678.9 m, 118 floors) | The model in `src/landmarks/merdeka118.js` has the OSM plan corners; its middle lies 4 m east and 7 m north of the OSM building middle. Height 679 m matches. | Not changed. It is now called "Menara Merdeka Maybank" (klia2, July 2026); the game keeps "Merdeka 118" until the owner decides. The glass was not compared with photos. |
| Stadium Negara | Commons pictures, OSM, Wikipedia | See the table below ("Stadiums"). | See below. |
| Stadium Merdeka | Commons pictures, OSM, Wikipedia | See the table below ("Stadiums"). | See below. |
| Pudu Sentral | OSM | Name board on its south front. | Real front: not known. |
| Tung Shin Hospital, Methodist boys' school, Victoria Institution | – | not built | Open. |

## Stadiums

Both stadiums were made by helper sessions from pictures and the map; I looked at them in the game, by day and by night.

| Part | Source | Matches | Still differs / not known |
| --- | --- | --- | --- |
| Stadium Negara, outside | Commons and news pictures (aerial June 2024, the front about 2018, the east side, the view from exit B); OSM outlines (a ring of 26 corners and a curved front block) | The round hall with a shallow dome of grey metal sheets in rows, a drum of golden timber slats under it, a flat concrete ring roof, steel struts leaning against the drum, and in front the curved block with its long canopy, red plates with the white letters "STADIUM NEGARA", dark windows with brass gates, white screens of triangle blocks at both ends, pink feet. Lit canopy and glowing letters at night. | **All heights are estimated** (the map says 7.8 m for the ring and 9.9 m for the front; the dome rise is 14 m). The struts may be props of the repair work of 2024 (not known). The back, the inside, the stone wall and the slope in front, the small text on the canopy, scaffolding and cranes: not built. |
| Stadium Merdeka | Wikipedia (25 000 seats, 14 tunnels, covered stand, four floodlight towers, reopened on 17 Aug 2024); pictures of the covered stand; OSM outline | An oval wall with 14 dark openings, the covered east stand with 14 scalloped shell-roof units on dark columns, four tall floodlight masts, grey-blue seats, a green striped pitch with the standard white lines and a blue eight-lane track. About 4200 triangles. | The pitch sits 6 m east of the middle of the outline (a guess). The heights of the masts (40 m) and stands, the places of the masts and of the openings, the seat colours: **not known**. The ground falls 6 m to the west and the map cannot cut into it, so the wall is up to 15 m high in the west (job for the shared code, see the handover). Another block of the map (an office, 94 m x 31 m) stays on the west side. Scoreboard, railings, seat blocks, turnstiles, flagpoles and all text: not built. |

## Blender

No shape here comes from Blender: all is made in code. A list of shapes that could be made with it later, with sizes and sources, is in `docs/handover/pasarseni.md`.

## For the guide and the tests

- The guide counts a place as free only when a person (0.35 m to each side) can walk to it: `plan.body` in `src/stations/hall.js`. Without it the guide
  pointed through gaps between ticket gates that nobody fits through at an angle, and flipped between two targets.
- `tests/merdeka-hall.test.js` walks the player from every street exit to the platform and back, and from the platform to Plaza Rakyat (the change).
