# Pasar Seni (KJ14, KG16) and what is around it

Looked up and built on 25 December 2026, in three rounds. **Round 1:** text pages and OpenStreetMap (positions of exits, buildings, bus
bays). **Round 2:** Google Street View in Chrome, no sign-in: the Petaling Street gate (imagery Jul 2022), the temple front (Jun 2024),
Entrance A of the MRT (Jun 2024), the bus hub under the LRT (Mar 2024), the outside of Central Market (Jul 2018). **Round 3:** photos on
Wikimedia Commons (the temple Aug 2024 and 2019, Central Market 15 Jul 2023, the bus bays Dec 2023 to May 2024) and walk-through videos on
YouTube, watched without sound (the MRT from the platform to Petaling Street, from the MRT to the LRT, and a 4K walk of August 2026).
Pictures were only looked at: nothing from them is in the game, and names are plain letters. Nothing was seen on the spot. Where a
picture gives no answer, the code says "not known". Positions are from OpenStreetMap (Overpass, 25 December 2026). Sources:
[Wikipedia](https://en.wikipedia.org/wiki/Pasar_Seni_station),
[klia2.info MRT](https://www.klia2.info/?p=3119), [klia2.info LRT](https://www.klia2.info/?p=304),
[mrt.com.my](https://www.mrt.com.my/stations/Central_Market_MRT_Station.htm),
[Malay Mail, 14 Aug 2017](https://www.malaymail.com/news/malaysia/2017/08/14/pasar-seni-the-pulse-of-the-city/1441881),
[Wikivoyage](https://en.wikivoyage.org/wiki/Kuala_Lumpur/Old_City_Centre),
[Commons: Central Market](https://commons.wikimedia.org/wiki/Category:Central_Market,_Kuala_Lumpur).

Files: `src/stations/pasarseni.js` (the stations, the street, the gates of Petaling Street), and in `src/stations/pasarseni/`: `hall.js` (the
ticket hall), `temple.js`, `market.js`, `hub.js` (the bus hub), `gate.js` (the gate at Jalan Sultan and the curved roof). Tests: `tests/pasarseni.test.js`, `tests/pasarseni-hall.test.js`.

## Stations

| Part | Source | Matches | Still differs / not known |
| --- | --- | --- | --- |
| MRT KG16 exits | OSM nodes `railway=subway_entrance`; Wikipedia; klia2 | **A** on Jalan Sultan (Petaling Street, Jalan Panggong) and **B** on Jalan Sultan Mohamed (bus hub) are the only street exits. The old data had four, taking the LRT's doors for MRT exits. | Lifts missing. |
| MRT entrance look | Wikipedia, klia2: "quartz" design; Street View Jun 2024 (entrance A) | Glass crystal entrances with **blue** diagonal frames and dark glass (as in Street View), station name board, "Tren MRT" board, green post with the letter. | Exact shape of the real pavilion: not known. |
| MRT ticket hall | videos (above); OSM | Three ways: **A** in the east (to Petaling Street) and **B** in the west (to the bus hub), both behind ticket gates, and the long arm with **C** (the way to the LRT, no ticket). White walls, blue panels with the "Confluence" theme (two rivers meet: pale green panels and blue river lines), blue stripes on the pillars, a dark timber-slat ceiling in the arm, ticket machines, boards on the ceiling, yellow marks with arrows on the floor, the wells with escalators. | The map has no rooms in the hall: **the shape is made up** (four plain rooms). Shops, the lift, toilets and customer service are missing, **not known**. The real station has more levels (the paid concourse and the bridge level). |
| Exit C | all sources, videos | C is the paid covered link (65 m) over Jalan Sultan Mohamed to the LRT, not a street exit. One walks it: from the end of the long arm up the long escalator and stairs in the house of Entrance C, and over the street on the bridge to the LRT. See "The way on foot (Exit C)" below. | The lift is missing. What differs in the looks: see there. |
| MRT platform | – | The shared look. | "Confluence" is not shown on the platform. |
| LRT KJ14 exits | Wikipedia, klia2, OSM (D, E); Street View Oct 2024 (D) | **D** to Jalan Tun Tan Cheng Lock, **E** to the walkway over the river (hanging boards "Pintu D", "Pintu E"). Both are walked with the guide from the platform to the street and back (`tests/ways-out.test.js`). | In OpenStreetMap D is at the north end, 59 m from the middle, in a covered corridor; here it stays at 27 m. See "Exit D of the LRT" below. The 400 m walkway is that of the map; since 28 December 2026 it goes down to the landing of E, which is open there. The guide leads over it (`shared/footways.js`): to five places on the other side it is up to 230 m shorter than the street. There it goes through a building, which is cut open around the footways of the map (`through` in `shared/stations.js`). What it looks like inside is **not known**. |
| LRT look | none | The game's own raised station (concrete, pink band). | Real roof, colours, concourse: **not known**. |
| Bus hub (HAB Pasar Seni) | Street View Mar 2024; Commons pictures (platforms B and D, Dec 2023 and 2024); OSM bus stops; klia2 list of 15 Nov 2026. For the buses, looked up on 28 December 2026: the [board at the station](https://commons.wikimedia.org/wiki/File:Pasar_Seni_December_2026_Bus_Routes.jpg) of December 2026, the timetable on [data.gov.my](https://developer.data.gov.my/realtime-api/gtfs-static) and the photos of the buses in [the note about them](../handover/road-vehicles.md) | The ground under the concrete LRT viaduct, bay signs on posts (B dark red, C dark green, D blue-grey) with the lines 750, 751, 640, 650, 772, 780, 600 and where each goes, a platform sign for each island, steel railings along the buses, yellow and black kerbs, yellow paving for blind people. **A bus stands at seven bays**, without a driver, and none of them drives: 750, 751 (B), 650, 640 (C), 780, 772 (D) and 600 (E), each of the kind that was photographed on this line. Weak devices show only 750 and 650. | The viaduct is not built here (it is the game's). Which bus runs on 780 is a guess: no photo of it was found. The number plates are made up. No buses at platform A (151, 180, 782, 851, 400, 450, 580, 590), at B5 (770) and at F (821): what these places look like is not known. Bay E and F signs are plain grey: no picture. The lines change often. |

### Exit D of the LRT (looked up on 25 December 2026, round 4)

The question: the city map has a block (9.9 m high, drawn as a closed house) where exit D really is, from 41 m to 83 m north of the middle of the station.
Does it stand there in reality, or is it a mistake of the map? **It stands there.**

- OpenStreetMap: node 10801231762 (`railway=subway_entrance`, ref D, name "Pintu D", level 1), 58.7 m north of the middle of the station and 2.8 m west of its
  axis (world -1815, 1647). It lies inside way 1160820410 (`building=yes`, L-shaped, 42 m long): that is the block. The station building itself is way 141466517
  (`building=train_station`, three levels, from 50 m south to 40.6 m north of the middle). Around the block: a covered bridge (way 1464950752) toward the
  river on the west, the customer service centre of Rapid KL (way 1081572653) on the east, covered footways to the bus hub.
- Street View (imagery Oct 2024, looked at 70 m north of the middle): a roofed **concourse corridor at level 1**, under the viaduct, north of the ticket gates,
  with a drinks kiosk and a cart, a board with the name of the station and the list of platforms, an escalator down to the bus hub on the east side and a railed,
  covered walkway toward the river on the west. Exit D is the north end of this corridor.
- So the block is real and was **not hidden**. The game's exit D stays at 27 m; the foot of its stairs is 17 m south and 10 m west of the real exit D. It is
  the place where the shared code can reach it (a gallery under the platforms from the end wall of the hall) and it works with the guide
  (`tests/ways-out.test.js`).
- What differs: the map draws the corridor as a closed block; the real corridor is open at the sides, with kiosks along it. The shops, the width and the
  roof of the corridor: **not known**.

## Buildings and streets (outside)

| Part | Source | Matches | Still differs / not known |
| --- | --- | --- | --- |
| Central Market | Commons photo of 15 Jul 2023, straightened and measured; Street View Jul 2018; OSM footprint; Wikipedia: Art Deco, 1937 | The front of 120 m in pale turquoise: the stepped middle bay with the name "CENTRAL MARKET" and the flag, tall dark windows with white stepped surrounds between piers, the white band with fine ribs along the top, a canopy along the front, the door board "PASAR SENI". | The photo is dark, so the colours are paler than in it and the true paint may differ. A few percent of the measures are guessed. The roof, the back, the plaza and the inside: **not known / not built**. The other walls of its block (south, west and north) are plain pale panels over a stone plinth with a white band along the top (`sides()` in `src/stations/pasarseni/market.js`): before, the city had painted made-up shops with names on them, such as a hardware shop and a noodle stall. The real sides: **not known**. It lies about 330 m north of the LRT (OSM; klia2 says 5 min on foot). |
| Petaling Street, the gate at Jalan Sultan | A photo of KL Walk Guide without a date (S9 in [jalansultan.md](jalansultan.md)), newer than Street View of Jul 2022 as it seems; OSM | Built anew on 30 December 2026 (`src/stations/pasarseni/gate.js`): red pillars with golden letters, 7.1 m apart, a **blue board with golden letters** "JALAN PETALING / 街廠茨 / PETALING STREET", a white band below it, a roof of **golden yellow tiles**, a big red lantern at each end. In Jul 2022 the tiles were green and the letters white. | Good to about 1 m. Only the first four letters on each pillar can be read. Its side to Petaling Street is a guess, the two coats of arms are plain shields. |
| Petaling Street, the curved roof from gate to gate | The same photo; OSM street line | White with panels in four colours, 11.4 m wide, 11.4 m high at its edges and 13.7 m in the middle, on slanting white columns at the sides of the street, with lamps. The map's own roof is one grey slab 4.2 to 4.9 m high that hid the gates and the lamps: it is hidden. The street is paved from house to house. | It was seen only at its south end. How it goes on, its real length and the paving farther in: a guess. Shops are the made-up ones of the map. |
| Petaling Street, the gate at Jalan Tun Tan Cheng Lock | Wikivoyage | Like the south gate of Jul 2022: green tiles, a blue board with white letters | It was not seen. Whether it has golden tiles by now is not known. Chinese letters need a font on the device; weak devices without one may show boxes. |
| Sri Maha Mariamman Temple | Commons pictures Aug 2024 (after the repainting) and 2019; Street View Jun 2024; Wikipedia/klia2/Malay Mail: founded 1873, gate tower 22.9 m; OSM footprint | The front of 42 m: the gate tower in the middle with its tiers (pink, blue, green and cream, gold crown, white figures), a dark doorway with a gold frame, and a two-storey wing on each side with columns, arched windows and friezes. | Where the pictures show no more, it is plain. The number of tiers and the figures are simplified. The hall and the court behind are rough, **not known**. The Tamil text of the temple's sign is **not verified**. |
| Kasturi Walk, Guan Di temple, Sin Sze Si Ya temple | klia2, Wikivoyage | not built | Open. |
| Jalan Panggong, the houses opposite Entrance A | Photos of 2019 to 2021 | Ten houses, the pavement and the marks on the road, built on 28 December 2026 with real shapes, after a drawing that the owner said yes to | See [jalanpanggong.md](jalanpanggong.md), also for what is a guess. |
| Jalan Sultan, the row across from Entrance A up to the gate of Petaling Street | Photos of 2019 to about 2025 | Eight houses, the low food front between them, pavements, crossings of small stones, lamps, lights and the covered walkway at Entrance A, built on 30 December 2026 with real shapes, after a drawing that the owner said yes to | See [jalansultan.md](jalansultan.md), also for what is a guess. Entrance A itself is still the small glass stair. |
| Jalan Hang Lekir, the way from the LRT station to Petaling Street | Photos of 2015 to about 2025 | Seven houses, the foot of the tower across the street with its restaurant, pavements, posts, lamps and lights, built on 31 December 2026 with real shapes, after a drawing that the owner said yes to | See [jalanhanglekir.md](jalanhanglekir.md), also for what is a guess, and for the ground: it was a hump of 3.9 m and is flat now. |
| Street in front of the entrances | OSM | Yellow paving at Entrance B (before Entrance A photos show none, so it went on 30 December 2026), post with the letter, signposts to Petaling Street, the temple, the LRT, the bus hub, Central Market. | Real signs, bus stops, crossings: not checked on the spot. Paving lines are short and guessed. |
| The tunnel mouth of the LRT beside the river, 300 m north of the station | OSM (30 December 2026): a path right over the tracks, up to a place where the footbridge to Dayabumi and three stairs meet | The tunnel goes on below that place. The path leads up on its roof, 2.6 m over the ground, and from there one gets on to the bridge and down three stairs | No photo is known. The heights are a guess, as low as the trains allow. At its west end the bridge may lead straight on to the square of Dayabumi, here a ramp and stairs lead down. |
| Confucian school, Dayabumi, GPO | – | not built | Open. |

## The way on foot (Exit C)

Looked up and built on 25 December 2026. Pictures were only looked at: nothing from them is in the game, and names are plain letters.
Sources:

- Wikimedia Commons: [the house from the LRT platform](https://commons.wikimedia.org/wiki/File:SBK_Line_Pasar_Seni_Link_Bridge_6.jpg)
  (and "Link Bridge 7"), [the bridge from the street](https://commons.wikimedia.org/wiki/File:SBK_Line_Pasar_Seni_LRT-MRT_Link_Bridge_1.jpg),
  [on the bridge](https://commons.wikimedia.org/wiki/File:SBK_Line_Pasar_Seni_LRT-MRT_Link_Bridge_2.jpg),
  [from the head of the escalators](https://commons.wikimedia.org/wiki/File:SBK_Line_Pasar_Seni_LRT-MRT_Link_Bridge_4.jpg),
  [the door from the bridge](https://commons.wikimedia.org/wiki/File:Pasar_Seni_MRT_Station_entrance_from_LRT_(220512)_01.jpg),
  [the long escalators](https://commons.wikimedia.org/wiki/File:KJ14_KG16_Pasar_Seni_LRT-MRT_Entrance_C_20260101_153502.jpg) (January 2026).
- Google Street View, imagery March 2024, on [Jalan Sultan Mohamed](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=3.14236,101.69543&heading=60)
  and Jalan Sultan.
- [klia2.info](https://www.klia2.info/rail/mrt-sbk/pasar-seni-mrt-station/), [Wikipedia](https://en.wikipedia.org/wiki/Pasar_Seni_station):
  a paid link of about 65 m, with a footbridge over Jalan Sultan Mohamed.
- OpenStreetMap: the footprint of the house, about 37 by 13 m, and its height, 12.1 m.

Seen there, and in the game: a house with a flat light roof, very dark folded walls in its west, and leaning glass with slanted
struts in its eastern half. The bridge leaves through its west end. On the bridge a grey band outside, strip lights, and names on
grey panels: "Pintu C" on the way to the LRT, "MRT Pasar Seni 16" on the way back.

The code: `src/stations/pasarseni/link.js`. Tests: `tests/pasarseni-walk.test.js`.

Simplified:

- The house is the plain four-sided shape of OpenStreetMap, on a plinth of black stone, with a roof that reaches over the walls and
  strips of light below it. The folds of the dark walls are made up. The real walls and roof have more corners.
- The blue frames are those of the entrances A and B. The pictures of this house show dark glass and grey struts.
- The real bridge looks open above a glass rail, with round columns. Here it is glazed all along, without columns inside.
- The stalls are made up: videos show a few, but their places, looks and goods are not known.
- The two names hang on the side walls at the head of the escalator, because the sign to the trains hangs across the way there.
- In the game the stations stand farther apart than in reality, so the way is longer than 65 m.

Not known:

- The exact shape, heights and colours of the house. Its south side was not seen and is drawn like the north side.
- Whether Entrance B is part of the same house. Street View shows a canopy at its south-west side that looks like the one of Entrance B in
  [this photo](https://commons.wikimedia.org/wiki/File:Pasar_Seni_MRT_Station_Entrance_B_(220714)_01.jpg). OpenStreetMap, and with
  it the game, has Entrance B about 35 m farther south, as a glass building of its own. The canopy is not drawn.

## Blender

No shape here comes from Blender: all is made in code. A list of shapes that could be made with it later, with sizes and sources, is in `docs/handover/pasarseni.md`.

## For job 7a (change of line)

- The covered link is exit C of the MRT, 65 m, paid to paid, over Jalan Sultan Mohamed. From the MRT concourse (B2) a long escalator (about
  30 to 36 seconds in the video) and stairs go **up** to the bridge level, "Pintu C", and a glazed bridge of 40 m and more with a few
  stalls joins the LRT concourse (level 1). Then up again to platform 1 (Gombak) or 2 (Putra Heights). Both stations have one island
  platform. In the game the stations stand about 115 m apart.
