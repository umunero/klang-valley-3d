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
ticket hall), `temple.js`, `market.js`, `hub.js` (the bus hub). Tests: `tests/pasarseni.test.js`, `tests/pasarseni-hall.test.js`.

## Stations

| Part | Source | Matches | Still differs / not known |
| --- | --- | --- | --- |
| MRT KG16 exits | OSM nodes `railway=subway_entrance`; Wikipedia; klia2 | **A** on Jalan Sultan (Petaling Street, Jalan Panggong) and **B** on Jalan Sultan Mohamed (bus hub) are the only street exits. The old data had four, taking the LRT's doors for MRT exits. | Lifts missing. |
| MRT entrance look | Wikipedia, klia2: "quartz" design; Street View Jun 2024 (entrance A) | Glass crystal entrances with **blue** diagonal frames and dark glass (as in Street View), station name board, "Tren MRT" board, green post with the letter. | Exact shape of the real pavilion: not known. |
| MRT ticket hall | videos (above); OSM | Three ways: **A** in the east (to Petaling Street) and **B** in the west (to the bus hub), both behind ticket gates, and the long arm with **C** (the way to the LRT, no ticket). White walls, blue panels with the "Confluence" theme (two rivers meet: pale green panels and blue river lines), blue stripes on the pillars, a dark timber-slat ceiling in the arm, ticket machines, boards on the ceiling, yellow marks with arrows on the floor, the wells with escalators. | The map has no rooms in the hall: **the shape is made up** (four plain rooms). Shops, the lift, toilets and customer service are missing, **not known**. The real station has more levels (the paid concourse and the bridge level). |
| Exit C | all sources, videos | C is the paid covered link (65 m) over Jalan Sultan Mohamed to the LRT, not a street exit: not drawn as one. In the game the stairs at the end of the long arm are marked "Pintu C: LRT Pasar Seni". | **Not walkable**: choosing C takes the player to the LRT station ("Change to"). See `docs/handover/pasarseni.md`, "For session C". |
| MRT platform | – | The shared look. | "Confluence" is not shown on the platform. |
| LRT KJ14 exits | Wikipedia, klia2, OSM (D, E) | **D** to Jalan Tun Tan Cheng Lock, **E** to the walkway over the river (hanging boards "Pintu D", "Pintu E"). | D is at the north end and about 59 m from the middle in reality; here it sits at 27 m (the code cannot go further). The 400 m walkway is not built. |
| LRT look | none | The game's own raised station (concrete, pink band). | Real roof, colours, concourse: **not known**. |
| Bus hub (HAB Pasar Seni) | Street View Mar 2024; Commons pictures (platforms B and D, Dec 2023 and 2024); OSM bus stops; klia2 list of 15 Nov 2026 | The ground under the concrete LRT viaduct, bay signs on posts (B dark red, C dark green, D blue-grey) with the lines 750, 751, 640, 650, 772, 780, 600, a platform sign for each island, steel railings along the buses, yellow and black kerbs, yellow paving for blind people. | The buses and the viaduct are not built (the viaduct is the game's). Bay E and F signs are plain grey: no picture. Bay A and B5: not known. The lines change often. |

## Buildings and streets (outside)

| Part | Source | Matches | Still differs / not known |
| --- | --- | --- | --- |
| Central Market | Commons photo of 15 Jul 2023, straightened and measured; Street View Jul 2018; OSM footprint; Wikipedia: Art Deco, 1937 | The front of 120 m in pale turquoise: the stepped middle bay with the name "CENTRAL MARKET" and the flag, tall dark windows with white stepped surrounds between piers, the white band with fine ribs along the top, a canopy along the front, the door board "PASAR SENI". | The photo is dark, so the colours are paler than in it and the true paint may differ. A few percent of the measures are guessed. The roof, the back, the plaza and the inside: **not known / not built**. It lies about 330 m north of the LRT (OSM; klia2 says 5 min on foot). |
| Petaling Street gates | Street View Jul 2022 (Jalan Sultan end); Wikivoyage; OSM street line | Red pillars with gold, **blue board with white letters** "JALAN PETALING / 茨廠街 / PETALING STREET" (the Chinese name is readable in the picture), gold-edged green tiled roof, red lanterns. A green roof on columns over the street from gate to gate, with lamps (the map's own roof over the street is one grey slab 4.2 to 4.9 m high that hid the gates and the lamps: it is hidden). | The gate at Jalan Tun Tan Cheng Lock was not seen. The roof is an even strip 8.4 m wide along the middle of the street; the real one is not as even (not measured). Both gates were looked at in the game by day and night. Exact arch shape and the real length of the roof: not known. Chinese letters need a font on the device; weak devices without one may show boxes. Shops are the made-up ones of the map. |
| Sri Maha Mariamman Temple | Commons pictures Aug 2024 (after the repainting) and 2019; Street View Jun 2024; Wikipedia/klia2/Malay Mail: founded 1873, gate tower 22.9 m; OSM footprint | The front of 42 m: the gate tower in the middle with its tiers (pink, blue, green and cream, gold crown, white figures), a dark doorway with a gold frame, and a two-storey wing on each side with columns, arched windows and friezes. | Where the pictures show no more, it is plain. The number of tiers and the figures are simplified. The hall and the court behind are rough, **not known**. The Tamil text of the temple's sign is **not verified**. |
| Kasturi Walk, Guan Di temple, Sin Sze Si Ya temple | klia2, Wikivoyage | not built | Open. |
| Street in front of the entrances | OSM | Yellow paving, post with the letter, signposts to Petaling Street, the temple, the LRT, the bus hub, Central Market. | Real signs, bus stops, crossings: not checked on the spot. Paving lines are short and guessed. |
| Confucian school, Dayabumi, GPO | – | not built | Open. |

## Blender

No shape here comes from Blender: all is made in code. A list of shapes that could be made with it later, with sizes and sources, is in `docs/handover/pasarseni.md`.

## For job 7a (change of line)

- The covered link is exit C of the MRT, 65 m, paid to paid, over Jalan Sultan Mohamed. From the MRT concourse (B2) a long escalator (about
  30 to 36 seconds in the video) and stairs go **up** to the bridge level, "Pintu C", and a glazed bridge of 40 m and more with a few
  stalls joins the LRT concourse (level 1). Then up again to platform 1 (Gombak) or 2 (Putra Heights). Both stations have one island
  platform. In the game the stations stand about 115 m apart.
