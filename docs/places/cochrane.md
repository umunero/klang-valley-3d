# Cochrane (KG21) and the places around it

Looked up on 25 December 2026: the map, two walking videos frame by frame, Street View (five places) and Wikipedia.
Code: `src/stations/cochrane.js`, helpers in `src/stations/cochrane/` (`boards.js`, `hall.js`, `street.js`), the entry `cochrane`
in `shared/stations.js` (none needed: the two exits of the data are kept). Photos, videos and map data are only for looking. Nothing of
them is in the game or in the repository. The videos were watched through screenshots, without sound. Names are written in plain
letters, without logos.

## Sources

| Short | What | Date |
| --- | --- | --- |
| OSM | OpenStreetMap through the Overpass API: MyTOWN (way 408780563), IKEA (way 405795473), Sunway Velocity Mall (way 458630896), the footway "To MyTOWN" (way 1055899486, layer -1), the covered bridge "To Sunway Velocity" (way 570883649, layer 1), the nodes "Pintu A" and "Pintu B", the bus stop "Stesen MRT Cochrane Pintu A" (KL892) | data of 25 December 2026 |
| Wiki | [Cochrane MRT station](https://en.wikipedia.org/wiki/Cochrane_MRT_station) on Wikipedia | read 25 December 2026 |
| V1 | Video `Mb7pzk0p26Q` (Jalan Jalan MRT), 5:15: the lower concourse, the gates, the platform, the long way to MyTOWN | about four months old when watched (2026) |
| V2 | Video `UDrNxDUYTi4` (Timmy Do Minh): the platform and the concourse; a train display in a frame shows 15 March 2025 | about 1 year old when watched |
| SV1 | Street View, a photo sphere near (3.1325, 101.7229): the open lot between the entrances, the white box with grey louvers, MyTOWN and its dark podium with grey patterned panels | July 2019 |
| SV2 | Street View at "33 Jalan Cochrane" from the road south of IKEA, looking north | May 2024 |
| SV3 | Street View photo sphere in the plaza of MyTOWN, looking west-north-west: a glass canopy with steel struts over restaurants, IKEA in the background | February 2019 |
| SV4 | Street View at "Lingkaran SV 1" and "Jalan 3/93a": the walls of Sunway Velocity Mall | May 2024 |

## The station

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Lower concourse (B3) | V1, V2, Wiki | White glossy panelled walls; columns in white with an orange stripe and a black foot; floor of pale beige stone outside the gates and black polished stone between them; a ceiling of dark brown slats with white lines of light; a row of silver ticket machines with blue screens against the wall; hanging signs "Platform 1 Kajang / Platform 2 Kwasa Damansara" in green | Width (16 m), distance of the gates (10 m), length of the free halls (30 m beyond the gates) and the number of gates (10 lanes): by eye from the videos, good to about 3 m. Wikipedia names the theme of the station "Urban Living": not looked at further |
| Ways down | V1 | Two escalator and stairs ways down to the island platform, side by side (one each side of the lane through the middle of the paid area) | Number and place of the real ways down: not known |
| Platform | V1, V2 | Island platform; black screen-door frames with a green strip; columns with an orange stripe; the sign "COCHRANE 21" | The real track-side wall is polished silver, ours is a plain panel. The pillars with the line diagram (Maluri, Cochrane, Tun Razak Exchange) are not built. The ceiling is lighter than the real one (by eye). The adverts on the doors are the shared generic ones |
| Long way to MyTOWN and IKEA | V1, OSM | White panelled walls, a dark ceiling, a floor of pale stone with black bars; at the end glass doors. The sign "MyTOWN IKEA Cheras" hangs where it leaves the free hall | **The real way is about 180 m long in all** (the footway in OSM, layer -1, of which about 40 m belong to the station). Ours is 140 m from the gates to the glass doors. The real way is diagonal with bends; ours is straight, because halls are made of rectangles. Behind the glass doors nothing is built (MyTOWN inside has beige tile floors in V1) |
| Stairs to the street | V1, Wiki | Two exits, A (Jalan Cochrane) and B (Jalan Shelley / Jalan Peel), with the shared escalator beside the stairs | **The position of both exits is the one of the data.** The node "Pintu A" of the map is 14 m from the exit A of the data, the node of B is 4 m from B. The data is kept |
| Depth | Wiki, data | Wikipedia: 32 m. The data puts the rails 17 m under the street, the hall 9 m under it | **Not resolved.** The depths come from the shared data |
| Names and codes | Wiki | Cochrane, KG21, Kajang Line; opened 17 July 2017 | |

## The street

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Entrances A and B | SV1, V1, Wiki | White box buildings with a flat dark roof of louvers over the stairs, open in front, the plate "MRT Cochrane" | Size and the shape of the roof: by eye. In SV1 a white box with grey louvers stands in the lot between the entrances; the generic city draws a similar louvered building at (1268, 2751). Whether it is the same: not known |
| Glass pyramid | Wiki, SV1 | A glass pyramid over the upper concourse in the plaza between the entrances | The real one is a skylight of the upper concourse (B1) that links to MyTOWN and IKEA. Ours is 11 m square and 6 m high, by eye, and only a roof: the upper concourse is not built (the way to MyTOWN starts in the lower concourse) |
| Bus stop at Entrance A | OSM | "Stesen MRT Cochrane Pintu A" (KL892) at its place on Jalan Cochrane; a bus; bollards, lamps, parked motorbikes | Line numbers on the board: not known. The bollards and the motorbikes are not from a picture |
| MyTOWN | OSM, SV1, SV3 | The walls that face the street are clothed in grey patterned panels over a dark podium, as in SV1, along the outline of the map (22 m high like the map building); the name in plain letters on a plate | The photo sphere SV3 shows another side with a glass canopy over restaurants. Only the walls from the corner at (1232, 2596) round the south front to the east end, about 230 m, are clothed, the rest is the generic city's. **The shop names on the clothed walls are gone** (the generic city draws made-up ones). The inside is not built |
| IKEA Cheras | OSM, SV2, SV3 | A plain blue box with its name in yellow plain letters on the south wall; 22 m (the map) | The glazed stair tower at the east end of the south wall and the old chimney behind are not built. The yellow of the letters and the blue: by eye |
| Sunway Velocity Mall | OSM, SV4 | The wall that turns to Lingkaran SV: large panels in orange, yellow, pale blue and white over a dark ground floor; the name on a plate | The real pattern is of slanted shapes; ours are full-height strips, with the colours by eye. The real walls are higher (6 or 7 floors): the map says 22 m and we keep to it. Only the north-west front is clothed |
| Covered bridge to Sunway Velocity | OSM | The map has a covered bridge "To Sunway Velocity" (layer 1) that leaves near Exit B and runs about 160 m to the south-west; the generic city draws it as a concrete deck on a pier | Not checked: whether people can climb to it and walk on it, how it looks inside |

## For the guide and the lesson

- In: the stairs of A or B, down to the lower concourse, through the gates, down to the platform. Out: the same way. Tested: both exits,
  the island platform, no menu, nobody gets stuck.
- The way to MyTOWN is walkable to its glass doors (140 m from the gates). Inside the mall nothing is built.
- The planner knows only the streets for the walk to MyTOWN (180 m), IKEA (380 m) and Sunway Velocity Mall (680 m). It does not know the
  tunnel or the bridge (shared code).

## What was checked, and what was not

Checked, 25 December 2026:

- The tests (`tests/cochrane.test.js`, 9): the exits, boards, heights, everything in reach of the walls, in by both exits and down to the
  platform, up and out by both exits, the walk to the glass doors and back. `npm test` 388 pass (the whole suite). `npm run build` works.
- In the game on "high", by day (11:00): the lower concourse from both ends, the way to MyTOWN (at 100 m, at the glass doors 142 m from the
  middle, and back along it from 146 m), the platform from both sides, both entrances, the pyramid, the bus stop, the front of MyTOWN, IKEA and the
  front of Sunway Velocity Mall.
- On "high", by night (21:00): the streets in front of the entrances and the front of MyTOWN, and the front of Sunway Velocity Mall.
- On "lowest": the front of MyTOWN by day; IKEA and the front of Sunway Velocity Mall by day and by night. On weak devices the panels of the Sunway
  front are three times as wide and come in another order, so that orange and yellow still show.
- After a jump to a far place the fronts need time: up to about 50 s in the test browser, which draws in software.
- Not checked: IKEA on "high" by night, MyTOWN on "lowest" by night, a phone or an old device, `npm run check:devices`, whether people can climb to the
  covered bridge.
