# The look of the monorail stations (job 9c)

B1, 25 December 2026, branch `lines-monorail` (cut from `lines-kelana-jaya`). The look will be `src/stations/lines/monorail.js`, for MR1 to
MR3 and MR7 to MR11. Hang Tuah (MR4), Imbi (MR5) and Bukit Bintang (MR6) have files of their own and keep them. The others have to look like their
brothers: the same colours, the same slanted posts, the same black steel under the hall.

**State:** photos and these notes (part 1), the ticket hall (part 2), the platform, the roof and the shell (part 3). Looking at every part from close by (part 4) is next.

## Sources

Only looked at, in the browser. Nothing was downloaded, nothing is in the game or in the repository, and no logo is drawn. All from Wikimedia
Commons, names as on the site (22 photos in all, these were the most useful):

| Station | Files | What they gave |
| --- | --- | --- |
| Titiwangsa MR11, the end station | "TItiwangsa Monorail Station concourse 2 to 6 (211030)", "to platform (211030)", "structure (211030)", "platform (230402)", "south concourse view (230402)", "platform signboard (230402)", "platform to LRT (230402)", "platform from MRT (230402)", "MR11 Titiwangsa Monorail Concourse 20221215 121248", "MR11 Titiwangsa MR Platform 2 20221215 121120" | gates, machines, the office, stairs, the board with all stations, the screens at the platform, the posts |
| Chow Kit MR10 | "MR10 Chow Kit MR Concourse 20230813 121128, 124035, 124617", "MR10 Chow Kit MR Platform 1 20230813 121007, 121020", "MR10 Chow Kit MR Entrance A 20230813 121322", "Chow Kit Monorail Station platform (240204)", "Chow Kit Monorail Station (220714)" | the office, gates, the steel frame behind them, the posts, the seat, the roof, the canopy over the stairs, the truss under the hall |
| Raja Chulan MR7 | "Raja Chulan Monorail Station (211030) 01 and 02", "Raja Chulan station (Kuala Lumpur Monorail) (exterior)", one Mapillary picture from the street | the name plate, the map on its post, the slanted posts, the deck over the road, the first colours (orange and cream, 2007) |

Hang Tuah, Imbi and Bukit Bintang were studied before, see `docs/places/`. Sizes and colours below are read by eye (good to about 10 %).

## What is typical

The hall is a roofed deck that is open to the sides, not a closed room. It hangs on a black steel truss over the street. Stairs lead up
to the platform; stations with lifts have a grey tower for them. Every part below is the same at all stations of the line.

### Ticket hall

| Part | What the photos show |
| --- | --- |
| Walls | Hardly any. A low railing of steel with mesh panels or glass, and behind the gates a frame of cream steel with X braces. Stairwells and lift towers: old ones are cream plaster, newer ones grey metal panels |
| Floor | Big pale grey tiles. Yellow tactile strips lead from the stairs to the gates |
| Ceiling | None. One sees the underside of the roof sheets, cream or white beams, a few tubes. Lamps are plain tubes |
| Signs | Green plates with white text, dark grey boards that hang from the roof (white text, arrows), a red LED board over the gates ("Sila pakai") |
| Gates | Five or six lanes in a row. Slim steel posts with a black top, a yellow slot and a red flap on each side |
| Office | A box with glass on three sides on a pale blue-grey base, a green band on top (the name and an "i"), a red panel at one side. It stands beside the gates, not at the wall |
| Machines | Two tall boxes, white with an orange-red face and a blue screen (Titiwangsa). None seen at Chow Kit |
| Maps | A line map in a white frame on a red post, a board with the list of stations (white, green head), a map of the whole network on a dark wall |

### Platform

| Part | What the photos show |
| --- | --- |
| Floor | Black glossy tiles with cream and orange squares, a yellow tactile line along the edge |
| Edge | Half-high screens: white frames, blue tinted glass, a door for each door of the train (2022 and later). Before: a railing of steel and glass |
| Back | Railing of steel with mesh or glass, trees and houses are seen over it |
| Seats | One seen: a bench of bent chrome tubes, no back. A red post with "HELP POINT". Boards that stand: white, green head, the stations of the line in a column |
| Posts | Round steel posts, 0.3 to 0.4 m, **slanted in pairs that lean together under the roof**. Orange-red and cream bands (Chow Kit, Raja Chulan) or grey with a green foot (Titiwangsa) |
| Lamps and boards | Tubes under the roof, red LED boards (time and words) that hang from it, green plates with the name |

### Roof and shell, from the street

| Part | What the photos show |
| --- | --- |
| Roof | A long barrel vault of corrugated sheets on white tubes that curve over the platform, like bows. The beams under it stay open. Dark under the sheets |
| Deck | A black steel truss with diagonals on both sides, a long green board with the name along the railing, concrete piers with rounded corners |
| Stairs | Steel and concrete stairs, an escalator in the middle at the busy ones. Over them a curved canopy of clear teal panels on white tubes (Chow Kit), white (Raja Chulan, 2007) |
| Colours | The first colours (2007) were orange and cream. After 2021 the plates are green. The posts kept their orange bands |

## What differs between stations

- **End stations** (Titiwangsa MR11, KL Sentral MR1): one platform, so the stairs and the office are in one place. KL Sentral is a big hub: this
  look is only the monorail part of it.
- The others (MR2, MR3, MR7 to MR10) have two platforms in the game. Their halls differ only in size and in the place of the exits.
- Old and new parts of the same station: stairwells with cream plaster are old, the grey panels and screens are newer. The look takes the newer
  one, and keeps a cream wall where a stair tower stands.
- A station with a file of its own (MR4, MR5, MR6) can take parts of this look with `import MR from './lines/monorail.js'`.

## What will be built

1. **Hall:** gates with red flaps, an office with a green band and a red side, two machines, a line map on a post, cream beams under a
   roof of sheets, a railing in place of the walls where the game lets us, green name plates.
2. **Platform:** black floor with cream and orange squares, the yellow line, the half-high screens, a bench of tubes, a post with a board of
   stations.
3. **Roof and shell:** the barrel vault on white bows with slanted posts in orange and cream, the black truss under the hall, a green name board, a
   canopy over each stair. Taken over from Imbi and Bukit Bintang, but lighter.

Budget: 5,000 triangles more than the usual station, 1,500 on weak devices.

## The ticket hall (part 2)

In `src/stations/lines/monorail.js`, key `inside`. The pieces of `parts.js` are used in the colours of the photos, the rest is drawn in the file:

| Part | What it is | Why |
| --- | --- | --- |
| Floor | Pale grey tiles | Chow Kit, Titiwangsa |
| Ceiling | Own: the grey underside of the deck, cream beams across wherever no stairs open it (every 2.7 m), a tube lamp under every second beam | the roof sheets and cream beams of Chow Kit |
| Walls, long sides | Own: a low panel of dark mesh with a steel rail, clear glass above, cream posts every 2.4 m, cream braces in every third bay, a dark beam on top. A doorway has two cream posts and a dark lintel with a line in the colour of the line | the open concourse with the cream steel frame behind the gates |
| Walls, ends | Own: plain plaster with a dark skirting | the old stairwells |
| Gates | `gates('flap')`: steel posts, black tops, red flaps, yellow plates, bars at the sides | red flaps on all photos. `flap` is the closest kind, the glass fence of Kelana Jaya is not seen here |
| Office | `counter('booth')`: glass on all sides, a base of pale blue-grey, the band in the colour of the line with the board "Customer Service". Own: a slim red panel beside its front | Chow Kit, Titiwangsa |
| Machines | `machines('cabinet')`, two, white with an orange-red face, the board "Mesin Tiket" over them | Titiwangsa |
| Map | `lineMap('stand')`, a white frame with the band of the line on a red foot | the map on a red post at Raja Chulan |
| Name plates | `signs`: green with white words, the same green as Imbi and Bukit Bintang | all photos |

`inside.ends` is `ends({ ... })` of `parts.js` with the slim red panel added at the side of the office. All places at the end walls are exactly 2.4 m deep, so the
office needed the fix of `ends()` in `lines-kelana-jaya` (the office when 2.2 m are free), which is merged here.

The numbers of the whole station (hall and platforms, then the street) are in the table of part 3 below.

## The platform, the roof and the shell (part 3)

In `src/stations/lines/monorail.js`, keys `platform` and `shell`. The stairs, boards, benches and the track side of the platform stay as they are.

| Part | What it is | Why |
| --- | --- | --- |
| Platform floor | Black tiles (dark grey in the light of the game), cream squares in rows that shift by half a step, none on the stairs and none on weak devices | black floor with cream squares on the photos |
| Platform back | Own: a low panel of dark mesh, clear glass over it between cream posts, a steel rail | the railing at Chow Kit and Raja Chulan |
| Roof | Own: one vault over both platforms (a circle segment, the eaves 3.05 m over the platform), a skin of tin outside and pale inside, white bows every 4.5 m (9 m on weak devices), tube lamps | the barrel vault on white arches |
| Posts | Own: in pairs every 9 m, outside the back of each platform, from the edge of the slab up and out to the eave, leaning together at a bow, red below and cream above (cream only on weak devices) | the slanted posts in orange and cream |
| Deck | Own: a box of black steel under the hall with a truss on each side (a chord above and below, diagonals every 3.2 m, 6.4 m on weak devices), a green band along the top, ribs and lamps below | the black truss under the stations |
| Piers | The usual round columns. MR8 has none in the map data | |
| Ways | Own: the bridge over the street and the stairs, each with a round roof of tin (white ribs, pale inside), cream posts, a white round column under the landing (two under a bridge over 9 m). It works for stairs that turn left or right at the landing and for stairs that go straight on (MR9 exit A) | the covered stairs of Chow Kit and Raja Chulan, and of Imbi and Bukit Bintang |

Triangles, strong devices / weak devices, against the usual station (`inner` is the hall and the platforms, `outer` is the street):

| Station | inner | usual | outer | usual |
| --- | --- | --- | --- | --- |
| MR1 | 4,976 / 3,892 | 3,646 | 4,344 / 2,342 | 2,854 |
| MR2 | 6,734 / 5,598 | 5,508 | 4,578 / 2,554 | 3,208 |
| MR3 | 6,758 / 5,624 | 5,514 | 4,610 / 2,570 | 3,208 |
| MR7 | 6,874 / 5,736 | 5,626 | 4,528 / 2,472 | 3,158 |
| MR8 | 7,292 / 6,156 | 6,066 | 4,448 / 2,300 | 2,990 |
| MR9 | 6,702 / 5,566 | 5,456 | 4,535 / 2,499 | 3,168 |
| MR10 | 6,774 / 5,640 | 5,528 | 4,348 / 2,316 | 2,970 |
| MR11 | 5,122 / 4,040 | 3,794 | 4,299 / 2,209 | 2,692 |

So the hall and the platforms have about 1,300 triangles more on strong devices (the limit is 5,000) and 90 to 250 more on weak ones (the limit is
1,500). The street has about 1,400 more on strong devices and about 600 fewer on weak ones. `tests/monorail.look.test.js` keeps these limits.

Not done: the half-high screens at the platform edge (the usual MR station has none, and the leaves that open with the train are only built for
the MRT), a bench of bent tubes and the red help point (the usual benches and boards stay, in the colour of `seat`), and the name of the station on
the green band of the deck (see below).

## Needed from the shared code

- Nothing is missing for the hall. The office needed `ends()` to ask for less than 2.4 m of depth: done in `lines-kelana-jaya`.
- `outside()` in `src/transit/stations.js`: the tools of `shell` have no `station` (the boards of the station, as the entrances get them). With it the green band of the deck could carry the name of the station, as on the real ones. Now the usual green name boards on the slab are the only names.
- `postsOf()` is empty for a vault (MR, KG, PY, SA), so `standsOn()` does not keep clear of the posts of an own roof. The monorail posts stand outside the back of the platform, so nothing needs it here.

## Checked, and not checked

- `npm test` (455 tests) and `npm run build` pass, after the merge of `lines-kelana-jaya` (the shared `ends()`, `COUNTER`, `gates()`).
  `tests/lines.test.js` checks the look (people get in and out, nothing they walk through, the budget). `tests/monorail.look.test.js` builds
  all eight stations in strong and weak form: the hall and the platforms stay under +5,000 triangles on strong devices and +1,500 on weak
  ones, and the street is not heavier on weak devices.
- By eye in the game, 3 to 6 m from each part: the hall at Chow Kit (MR10) by day and by night on "medium", and again after the last merge (office
  with the red panel, machines, map, gates); MR1, the hall with stairs that open the ceiling; the platform and the street at MR10 and MR9 by day and
  by night; MR11 and MR8 on "lowest" (the way with the longest stairs, the platform with one track).
- The before / after sheet: `check-results/monorail-before-after.jpg` (9 views of Chow Kit by day and by night, the same camera for both, level
  "medium"). The folder is not in git: the sheet is also in the shared notes folder of the lead session.
- Not looked at one by one: MR2, MR3 and MR7. They use the same code as MR9 and MR10, only with other lengths of the stairs.
- Not checked: other devices than this Mac (no `npm run check:devices`, as asked), and the lowest level at every station.
