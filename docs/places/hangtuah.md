# Hang Tuah (LRT AG9 and SP9, Monorail MR4) and LaLaport

Studied on 25 December 2026 for the branch `place-imbi-hang-tuah`. Code (when built): `src/stations/hangtuah.js` and
`src/stations/hangtuah/`, the entry `hangtuah` in `shared/stations.js` (one site, three codes).

Marks as in [bukitbintang.md](bukitbintang.md): **[M]** measured in several pictures, **[R]** read off a picture by eye, **[G]** a guess.
Photos, videos and map data are only for looking. Nothing of them is in the game or in the repository. Names are plain letters, without logos.

## Sources

| Short | What | Date |
| --- | --- | --- |
| SV | Google Street View on Jalan Hang Tuah, cars: "10 Jln Hang Tuah" (x -640, z 1925, three directions), "Jln Hang Tuah" (x -582, z 1877, two directions), the corner (x -581, z 1806), a covered path west of the LRT station (x -642, z 1983) | June and September 2024 |
| OSM | OpenStreetMap through Overpass: the entrances, the corridors (layer 1), the covered paths, the rails | 25 December 2026 |
| W | Wikipedia, "Hang Tuah station": levels, history, what is around | read 25 December 2026 |
| KLW | KL Walk Guide, "LRT Hang Tuah station to LaLaport mall": the way, in words | November 2022, read 25 December 2026 |
| Map | The map of the game (`public/data`) and the stations in `public/data/transit.bin` | as in the repository |
| WC | Wikimedia Commons, "Category:Hang Tuah Monorail Station": the platforms, the hall, the gates, the station from the street | October 2021, seen 25 December 2026 |

## What the places are

Two stations that are one: the **LRT** (AG9 Ampang Line, SP9 Sri Petaling Line; opened 1996) and the **monorail** (MR4; opened 31 August
2003). Since 2012 to 2013 the paid areas are linked (W), so people change lines without a ticket, and the link goes on to LaLaport.

- **LRT** (W): the platforms are below the street in a cutting, with a ticket hall on the ground above them, reached by stairs, escalators
  and lifts; exit to Jalan Hang Tuah. OSM has the rails in a tunnel (layer -1) at the station. In the game: kind "ground", hall 5.45 m
  above the rails, one exit A, platforms at 9.0 m from the middle.
- **Monorail** (W): elevated, over Jalan Hang Tuah, "longer than other monorail stations"; two exits to both sides of the street, before the
  link. In the game: kind "high" (hall 5.4 m under the rails), made-up exits B and C.
- **The way** (KLW, OSM): LRT ticket hall, escalators up to the link, the monorail station, out through the gates on the right, over the
  link bridge to LaLaport. "The whole walk takes about four minutes." In OSM it is one covered corridor from the monorail hall to the
  corner at (-603, 1927) and on to LaLaport (-529, 1922); a second corridor leaves the corner towards the LRT hall through (-617, 1947)
  and (-631, 1966) to (-605, 1985): about 80 m.

| Where | OSM place (x, z) | In the frame of MR4 (u along the track towards north-east, v positive to the south-east) |
| --- | --- | --- |
| Exit A | -641, 1902 | u -14.9, v -16.5: west side of the street |
| Exit B | -609, 1877 | u 25.7, v -14.6: west side, north-east end |
| Exit C | -631, 1938 | u -30.8, v 17.3: east side, south-west end |
| Exit D | -555, 1907 | u 47.0, v 43.4: by LaLaport, an escalator up (OSM) to the link at (-574, 1923) |
| The corner of the links | -603, 1927 | u -2.4, v 27.2 |
| LaLaport, west door | -529, 1922 | u 56.9, v 71.7 |
| LaLaport north door | -407, 1816 | |
| LaLaport south door | -414, 1986 | |

The two stations are 90 m apart: MR4 at (-619, 1905), AG9 and SP9 at (-607, 1995).

## What Street View shows (SV, June and September 2024)

1. **The monorail station from below**: a big grey concrete box over the street with a dark underside of steel ribs, a round concrete
   pier, scaffolding and an orange ladder on the pier. On its side a long **blue name board** "BBCC - Hang Tuah" with the three codes
   MR4, AG9, SP9 in coloured boxes and "LRT Ampang/Sri Petaling Line". **[R]**
2. **The hub building**, new (2012 to 2013): a white box of three levels, **horizontal louvres** in white and grey over most of its front,
   a thin white eave at the second level, shutters at the ground; at its north end a **grey ribbed drum** with the name board. **[R]**
3. **The LRT entrance**: a **red ribbed roof** over the entrance with a white and grey box behind it, on the east side of the street. **[R]**
4. **A long covered path** along the west side of the street, a flat roof on slim columns and panels with a star pattern, a green
   fence behind. **[R]**
5. **LaLaport**: big white walls, blue banners, a curved front with a canopy at the corner, a tower with a green net being built
   behind it (BBCC). The link bridge reaches the mall at the first floor. **[R]**
6. South of the LRT station: shophouses (Lorong Merbau), a covered path of corrugated sheet along a white wall to the LRT station
   from the west. **[R]**
7. Jalan Hang Tuah: three lanes each way, a median with the concrete pier of the monorail; the black and white painted kerb. **[R]**

## What the game has now, and what differs

Built on the branch `place-imbi-hang-tuah` (25 December 2026). Two sites, one file each, because one shell serves all stations of a
site and the two stations look nothing alike: `hangtuah` (monorail MR4, `src/stations/hangtuah.js`) and `hangtuahlrt` (AG9 and SP9,
`src/stations/hangtuahlrt.js`). The parts are in `src/stations/hangtuah/`.

- **Exits of MR4**: A, B and C at the real entrances (the stairs end 1.6 m, 5.7 m and 1.7 m from the OpenStreetMap entrances). B is the
  one that is off: the stairs of the game are 12 m long and may not begin nearer than 16 m to the middle of the hall, and the real
  entrance is 25 m from it. A and B stand on the north-west pavement, C on the south-east one, as in Street View. Exit D (the escalator
  at LaLaport) is not built: it belongs to the link and to the mall.
- **The box** (`monorail.js`): a slab of grey concrete 52 m long over both carriageways, dark ribs under it with braces, lamp strips, the blue
  board "BBCC - Hang Tuah" with the three code chips at both ends, and five big round piers in the median with a T on top and a rust
  coloured duct on the end ones. The stairs to the street are the usual ones.
- **Platforms, vault and hall** (issue 40, 25 December 2026): the look of the line (`monorail()` of `src/stations/lines/monorail.js`) in the colours of the photos
  (WC): a grey ribbed vault on grey bows, slanted posts that are green below and grey above, black tiles with orange-brown squares, dark grey signs with white words;
  in the hall a grey ceiling with round lamps and a dark office. The name boards of the platforms rest on the rail now (before, they touched nothing).
- **The link** (`link.js`): from a door in the south-east wall of the hall (the hall is 8 m over the street) the covered link
  runs over the road, along the grey round building (the "drum") and over the shops to the west door of LaLaport at 6.6 m. It is
  3.2 m wide with green glass sides, a ribbed grey roof and round white columns every 15 m; the line is the same in `shared/stations.js`
  (a test checks this). The player walks on it.
- **The hub** (`hub.js`): the white three-level building of the LRT entrance, with shutters at the ground, louvres above and the grey
  drum with the banner "BBCC - Hang Tuah". Heights are guessed (about 16 m for the hub, 7.4 m for the drum).
- **The street** (`street.js`): the covered path from A to B with the fence of panels with a star pattern.
- **LRT** (`hangtuahlrt.js`): the hub as above, and a wide flat red ribbed roof on white posts over the entrance A, with its name board.
- **LaLaport**: see `docs/places/lalaport.md` (made by a helper session): the real outline with the round bronze west end, the glass along the
  Grand Steps and the louvre wall along Jalan Pudu. The link ends at its west door (porch floor 6.5 m over the street). The door is shut by an invisible
  wall, because the mall has no inside; nobody can walk through it. The map's five boxes of the mall and the two grey boxes of the covered link
  and the covered escalator (`hide` in `shared/stations.js`) are not drawn any more.

Checked: `tests/hangtuah.test.js` (exits near the map, the link line, a robot that walks with the guide from every exit to both
platforms and back, also at the LRT), `tests/stations.test.js` (triangle budgets); by eye by day and by night on "high" and "lowest"
from the street at both ends and from above.

Size (25 December 2026, counted with the helpers of the tests, strong devices and weak ones): the monorail file has `far` 5,344 triangles (weak 1,766)
and `near` 2,008 (826); LaLaport is 3,976 of `far` (weak 968). The shell is 4,028 (weak 3,444) where the usual shell of the shared code is 3,480, so +548
on strong devices and -36 on weak ones (the slab with its ribs 668, the piers 236; the roof and the ways are the usual ones). The file of the LRT has
`far` 564 (88) and `near` 244 (126).

What differs from the real place (all as far as seen):

- The slanted ribs of concrete at the sides and the green glass in front of the platforms (WC, from the street) are not built. The real ceiling of the hall has
  slats; the game has plain grey panels.
- The inside of the paid link, the gates and the way between the LRT hall and the monorail hall are not built. In the game the two stations
  stay two stations: you leave one and walk in the street to the other. The real free change needs a shared **passage** (see below).
- The number and the distance of the piers (five, 12 m apart) are a guess from two pictures.

## Round 3b: the lead's checks (floating parts, flicker), what was mended and what is open

Mended: the T caps of the piers in the median are 1 cm bigger than the beams they carry (the dark beams and the concrete had the same underside and the same
sides: 13 m2 and 8 m2 of torn paper seen from the street). The strip lamps under the deck hang on every second rib, in both forms.

Open (not done): on both platforms of Hang Tuah LRT (AG9, `hangtuahlrt.js`) a column of the roof stands in front of six posters (u -31.77, 22.69 and 31.77, at v -8.93
and 8.91); the posters are drawn by the shared code at fixed places. The row of columns has to leave 0.7 m free beside each poster (0.88 m wide). Not changed: the columns are not in `hangtuahlrt.js` (that file is only the entrance), they
come from the shared code for the platforms of the older LRT lines, so the change belongs there (skip a column within 0.7 m + 0.44 m of a poster, or move the posters).

## Needed from the shared code

- **A passage between the two stations of Hang Tuah.** `src/transit/passage.js` has only Masjid Jamek in `PLACES`. For Hang Tuah the
  player should walk from the LRT hall (ground floor, `hangtuahlrt`) through the paid link to the monorail hall (`hangtuah`) without a
  new ticket, and the guide should say "change here". The way is the corridor of the map: LRT hall, corner (-617, 1947), (-603, 1927),
  link to the monorail hall door at (-613, 1912).
- **Shell parts that can use the usual part.** Done by the last `shared-code` (25 December 2026): `yield* t.usual()` in a `shell` part draws
  the usual one, and the file can add to it.
- **Dev server:** `npm run dev:still` resolves `import.meta.glob` for the station files when it starts, so a new station file is only
  seen after the server is restarted.

## Not seen yet

- The inside of the link, how it meets the LRT hall, the north and south front of LaLaport, Victoria Institution, the monorail station from
  above.
