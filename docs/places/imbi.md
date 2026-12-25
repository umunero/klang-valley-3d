# Imbi (Monorail MR5) and Berjaya Times Square

Studied on 25 December 2026 for the branch `place-imbi-hang-tuah`. Code (when built): `src/stations/imbi.js` and `src/stations/imbi/`, the entry
`imbi` in `shared/stations.js`.

Marks as in [bukitbintang.md](bukitbintang.md): **[M]** measured in several pictures, **[R]** read off a picture by eye, **[G]** a guess.
Photos, videos and map data are only for looking. Nothing of them is in the game or in the repository. Names are plain letters, without logos.

## Sources

| Short | What | Date |
| --- | --- | --- |
| SV | Google Street View on Jalan Imbi, cars: "1 Jln Imbi" (x -257, z 1682, under the west end of the station, four directions) and "Jln Imbi" (x -352, z 1718, looking east) | May 2024 |
| SVi | Street View inside Berjaya Times Square, made by other people. Looked at only to see how a corridor of the mall looks; it is not used for the outside | August 2016, July 2018 |
| OSM | OpenStreetMap through Overpass: the five entrances, the footbridges (layer 1), the covered footway, the corridors inside the mall | 25 December 2026 |
| W | Wikipedia, "Imbi station": levels, number of exits, opened 31 August 2003 | read 25 December 2026 |
| Map | The map of the game (`public/data`) | as in the repository |

## What the station is

- Elevated, over Jalan Imbi, two side platforms, concourse one level below them (L1: gates, ticket machines, an escalator up from the
  street for people outside the gates), a "pedestrian linkway" (the footbridges) at the same level (W). **[M]**
- **Five exits**, A to E. Two on the west side lead into Berjaya Times Square and Plaza Berjaya across the road, two on the east side
  lead to both sides of Jalan Imbi (W). In the game the station has two made-up exits, B and D.
- In the game's frame of the station (u along the track, towards east-north-east; v across it, positive to the south):

| Exit | OSM place (x, z) | u, v in the station frame | What it is |
| --- | --- | --- | --- |
| A | -209, 1639 | 38.5, -21.5 | north side, east end; wheelchair "limited" in OSM; steps at layer -1 in OSM |
| B | -244, 1646 | 3.0, -24.6 | north side, middle; a footbridge leads there (-236, 1663) to (-244, 1646) to (-254, 1635) |
| C | -195, 1678 | 41.0, 19.9 | south side, east end; steps up to the bridge level at (-225, 1688) |
| D | -244, 1689 | -9.1, 16.7 | south side, a bridge (-244, 1689) to (-235, 1686) |
| E | -231, 1700 | 0.3, 30.9 | south side, the steel stair tower of Berjaya Times Square; a bridge (-237, 1680) to (-231, 1700) |

- Jalan Imbi under the station: two carriageways, 10.7 m (north, centre at v -7.8) and 17.3 m (south, centre at v +4.4), with a gap of
  about 2 m between them under the middle of the station. **[M]** from the map, SV shows three lanes and a bus lane.

## What Street View shows (SV, May 2024)

1. **The deck from below**: black steel trusses, concrete piers with a steel Y on top. The piers stand in the strip between the
   carriageways and in the pavement. **[R]**
2. **The steel stair tower at the west end** (exit E): a zigzag of three flights with landings, grey steel, railings with a flat top
   rail, a green sign at each landing, fixed to the front of the mall. At the top an **arched canopy** over the landing and a **covered
   bridge**: a boxy tube with a pale roof that slopes up, a white panel on its side with a worn picture. **[R]**
3. **Berjaya Times Square**: the podium and the two towers are **copper brown** with vertical ribs and a stepped crown; the corner
   of the podium is round. The map has 203 m for the towers. **[R]**
4. **West of the station** on the north side: a long grey building with an arcade and palm trees. A construction hoarding (green) along
   the south pavement, where Plaza Berjaya was.
5. The pavement edge is painted black and yellow; a red and white bus lane marking on the south carriageway. **[R]**

## What the game has now, and what differs

- The station has the usual vault roof, the usual hall box and two stairs that the data script made up.
- The map has the footbridges of OSM already (lifted paths at 5.8 m), but all as plain grey slabs.
- The towers of Times Square are plain glass boxes.

## Not seen yet

- The platforms and the roof at platform level (no picture), the east end of the station and the entrances A and C from the street
  (Street View there snaps to the indoor pictures of the mall), the inside of the concourse.
- How the covered bridge reaches the mall at level 3 and what the mall's street front looks like along Jalan Imbi.
