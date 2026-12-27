# The look of the monorail stations (job 9c)

B1, 25 December 2026, branch `lines-monorail` (cut from `lines-kelana-jaya`). The look will be `src/stations/lines/monorail.js`, for MR1 to
MR3 and MR7 to MR11. Hang Tuah (MR4), Imbi (MR5) and Bukit Bintang (MR6) have files of their own and keep them (since issue 40 MR4 and MR5 take the hall, the
platforms and the vault from this look, in their own colours, and MR1 really has it: the place KL Sentral had hidden it). The others have to look like their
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
| Ceiling | Own (round 2): the underside of the roof sheets, folded metal in pale cream with the ribs along the hall; cream beams across every 2.7 m (5.4 m on weak devices) that stop at the opening of a stair, so that stations with stairs have them too; a duct and a conduit along the hall (not on weak devices); plain tube lamps under every second beam, not near a stair | the roof sheets, cream beams and plain tubes of Chow Kit |
| Stairs | `inside.stairs`: the cream of the stairwells (0xd9cfb4) | the old stairwells with cream plaster |
| Columns | `columns()` of `parts.js` (B6): slim round steel columns, 0.3 m, light steel grey on a dark foot, every 10.5 m in one row a little beside the middle of the hall; the piece keeps them away from gates, machines and stairs | Chow Kit concourse 1 and 3 and Titiwangsa concourse 13 show slim round columns near the gates |
| Guide path | `guide()` of `parts.js` (B6): the yellow ribbed path with dots at the turns from every gate to the foot of every stair; flat on weak devices | yellow tactile strips from the stairs to the gates on all concourse photos |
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
| Platform floor | Black tiles (dark grey in the light of the game), cream squares 0.56 m wide in a lattice (rows shift by half a step; since round 3 twice as many and twice as wide), none on the stairs and none on weak devices | black floor with cream squares on the photos |
| Platform back | Own: a low panel of dark mesh, clear glass over it between cream posts, a steel rail | the railing at Chow Kit and Raja Chulan |
| Roof | Own: one vault over both platforms (a circle segment, the eaves 3.05 m over the platform), a skin of tin outside and pale inside, white bows every 4.5 m (9 m on weak devices), tube lamps | the barrel vault on white arches |
| Posts | Own: in pairs every 9 m, outside the back of each platform, from the edge of the slab up and out to the eave, leaning together at a bow, red below and cream above (cream only on weak devices) | the slanted posts in orange and cream |
| Deck | Own: a box of black steel under the hall with a truss on each side (a chord above and below, diagonals every 3.2 m, 6.4 m on weak devices), a green band along the top, ribs and lamps below | the black truss under the stations |
| Lid | Round 2, `lid()` in `src/stations/monorail/lid.js`: a slab of concrete between the beams, from the edge of one platform to the edge of the other, as long as the hall (from the platform to the far edge of the hall at the end stations). Without it one looked down through the track into the hall: the monorail has one beam for each track and nothing between them, the other lines have a track bed | the fault that the lead found at Chow Kit |
| Piers | The usual round columns. MR8 has none in the map data | |
| Ways | Own: the bridge over the street and the stairs, each with a round roof of tin (white ribs, pale inside; clear teal panels at MR8, MR9 and MR10, see round 3), cream posts, a white round column under the landing (two under a bridge over 9 m). It works for stairs that turn left or right at the landing and for stairs that go straight on (MR9 exit A) | the covered stairs of Chow Kit and Raja Chulan, and of Imbi and Bukit Bintang |

Triangles, strong devices / weak devices, against the usual station (`inner` is the hall and the platforms, `outer` is the street):

| Station | inner | usual | outer | usual |
| --- | --- | --- | --- | --- |
| MR1 | 5,456 / 4,000 | 3,646 | 4,362 / 2,360 | 2,854 |
| MR2 | 7,602 / 5,768 | 5,508 | 4,596 / 2,572 | 3,208 |
| MR3 | 7,556 / 5,784 | 5,514 | 4,628 / 2,588 | 3,208 |
| MR7 | 7,706 / 5,902 | 5,626 | 4,546 / 2,490 | 3,158 |
| MR8 | 8,160 / 6,326 | 6,066 | 4,466 / 2,318 | 2,990 |
| MR9 | 7,500 / 5,726 | 5,456 | 4,553 / 2,517 | 3,168 |
| MR10 | 7,572 / 5,800 | 5,528 | 4,366 / 2,334 | 2,970 |
| MR11 | 5,824 / 4,186 | 3,794 | 4,317 / 2,227 | 2,692 |

So the hall and the platforms have 1,810 to 2,094 triangles more on strong devices (the limit is 5,000) and 260 to 392 more on weak ones (the limit is
1,500). The street has 1,388 to 1,625 more on strong devices and 465 to 672 fewer on weak ones. The numbers are the same for the stations with a file for
single stations (round 3): only a colour changes there. `tests/monorail.look.test.js` keeps these limits.

Not done: the half-high screens at the platform edge (the usual MR station has none, and the leaves that open with the train are only built for
the MRT), a bench of bent tubes and the red help point (the usual benches and boards stay, in the colour of `seat`), and the name of the station on
the green band of the deck (see below).

## Single stations beside their photos (round 3)

All eight stations were looked at in the game (hall, platform, street, from 3 to 6 m) beside the photos of Wikimedia Commons (only looked at, nothing taken from
them, no logos): Medan Tuanku 44 photos, Bukit Nanas 30, Tun Sambanthan 22, Maharajalela 19, Raja Chulan 5, Titiwangsa 31, KL Sentral 34 and Chow Kit 20
(the last one in round 2). What was clearly different at single stations is built in small files with `codes`; they call `monorail({ ... })` of
`monorail.js` with a few colours (`roof`, `post`, `way`, `wayKind`, `wayInner`, `squares`, `stairs`) and change nothing else, so the triangles stay as they were.

| Station | What the photos show | In the game |
| --- | --- | --- |
| MR8 Bukit Nanas, MR9 Medan Tuanku, MR10 Chow Kit | The roofs over the stairs and the covered bridges are clear teal panels on white tubes (10, 13, 14 at Bukit Nanas; 11, 21 to 24 and 27 to 31 at Medan Tuanku) | `monorail-teal.js`: the ways have a smooth teal roof, pale teal inside. Seen from the street at all three |
| MR2 Tun Sambanthan | A newer station: a roof of blue-grey metal (photos 3, 4, 13 to 16), white and light grey walls in the hall, not cream plaster (5 to 12) | `monorail-tunsambanthan.js`: a blue-grey skin on the vault (it shows from above and at the ends of the vault, not from the street below it), light grey stairwells, amber squares |
| MR3 Maharajalela, MR7 Raja Chulan, MR11 Titiwangsa | The platform floors are black with large orange and tan squares or diamonds (Maharajalela 9 to 11, Raja Chulan 2 and 3, Titiwangsa 10 to 12 and 21 to 23, Tun Sambanthan 17 to 21). At Medan Tuanku (38 to 42) they are cream and tan | `monorail-amber.js`: amber squares. The others keep cream |
| All | The squares on the photos are much larger than ours were | In `monorail.js`: 0.56 m squares in a lattice instead of 0.32 m ones in a loose grid |

Not built, in the order I would do it:

- White round roofs over the ways at Raja Chulan (2007) and Maharajalela (photo 2, a white steel arch with lamps). One more file with `codes: ['MR3', 'MR7']` and `monorail({ way: 0xeceeed })`.
- Two colours in the floor (orange and tan, as at Titiwangsa and Maharajalela): the floor takes one colour for all of its squares. For two it needs a second pass in `platform.more`.
- KL Sentral (MR1): the photos show a hall of timber slats and a long covered walk with a skylight (photos 14 and 15), which is part of the mall. Not built.
- Titiwangsa (MR11): a big sweeping blue-grey roof over the interchange (photos 18 to 20); the photos show it only from far.
- Night: all eight stations were looked at by night in round 3 (hall, platform and street; MR9 and MR8 street, MR2 hall and platform; the rest as sets of three).
  The teal roofs stay teal under the lamps, the light grey stairwells of MR2 stay light, the amber squares stay amber. The first "night" pictures of
  MR2, MR3, MR9, MR10 and MR11 had been taken before the sky had changed (the Browser pane is a hidden page) and showed day: they were taken again with a
  pause of 14 s. Nothing was wrong at night. The board over the platform of MR1 shows no words at that moment (the usual station has it too).

## Round 3b: faults found by the lead's checks (floating parts, flicker)

- The name boards of the platform stands (shared code, `stations.js`, foot at 1.38 m over the floor) hung above the rail at the back of the platform
  (1.22 m) and touched nothing. The rail is now at 1.3 m, the board rests on it. The glass and the posts follow.
- Coplanar faces, mended: the posts at the back of the platform and in the hall stand 1 cm out of the mesh, the rail and the lintel; the cream beams of the
  ceiling go 1.5 cm into the walls; the dark lintel over a door has no underside (the green frame has one).
- The lamps under the deck hang on a rib now, also on weak devices (every second rib has one; before, they were 12.8 m apart there and missed the ribs).
- Left to the shared code (pull request 23): the stair walls and the escalator sides that stand in the plane of the mesh wall of the hall (`4b5256` and `2b2f33` with `d9cfb4`, `b8bfc3`).

## Needed from the shared code

- Nothing is missing for the hall. The office needed `ends()` to ask for less than 2.4 m of depth: done in `lines-kelana-jaya`.
- `outside()` in `src/transit/stations.js`: the tools of `shell` have no `station` (the boards of the station, as the entrances get them). With it the green band of the deck could carry the name of the station, as on the real ones. Now the usual green name boards on the slab are the only names.
- The lid between the beams is better in `track.js`: the monorail track is drawn there, and every monorail station (also Kuala Lumpur Sentral's and any later one) would have it without a call in its `deck`. Today the four decks that replace the usual one call `lid()` (this look, Hang Tuah, Imbi, Bukit Bintang); the usual deck (`hallShell`) has no top between the platforms either.
- `postsOf()` is empty for a vault (MR, KG, PY, SA), so `standsOn()` does not keep clear of the posts of an own roof. The monorail posts stand outside the back of the platform, so nothing needs it here.

## Checked, and not checked

- `npm test` (457 tests) and `npm run build` pass, after the merge of `roof-light` (grey looks grey under a roof) and of `lines-kelana-jaya`.
  `tests/lines.test.js` checks the look (people get in and out, nothing they walk through, the budget). `tests/monorail.look.test.js` builds
  all eight stations in strong and weak form: the hall and the platforms stay under +5,000 triangles on strong devices and +1,500 on weak
  ones, and the street is not heavier on weak devices.
- By eye in the game, 3 to 6 m from each part. Round 1: the hall, platform and street at MR10 and MR9 by day and night, MR11 and MR8 on "lowest".
  Round 2: by day the ceiling of the hall, the platform and the lid at MR10, MR2, MR3 and MR7 (and the street at MR2); the ceiling where stairs open it
  (MR10, MR2, MR3, MR7) and at the end station MR1; by night the hall and the lid at MR10; on "lowest" the hall, the platform and the lid at MR1 (one
  platform: the lid reaches to the far edge of the hall). The colours after `roof-light` are right at all of them: grey floor, cream stair walls, black
  platform, cream sheets. MR8, MR9 and MR11 were not looked at again (same code).
- The lid is also in Hang Tuah, Imbi and Bukit Bintang (branch `place-imbi-hang-tuah`, pull request 15): looked at from a platform at all three.
- The before / after sheet of round 1: `check-results/monorail-before-after.jpg`. The folder is not in git: see the shared notes folder of the lead session.
- The pieces of B6 (`columns`, `guide`, merged from `lines-kelana-jaya`, 71c9db1 and dd05662) are used: looked at at MR10 and MR1 by day (the path
  runs from the gates around the machines and columns to the stairs, with dots at the turns). Not used: `beams()` and `fan()` (the ceiling is my own,
  it was made after the photos before the shared one existed; the photos show no fans).
- Round 3: `npm test` (467 tests) and `npm run build` pass. `tests/monorail.look.test.js` now builds MR2, MR8, MR9 and MR10 with their own files, and checks that
  `ownOf()` gives them the right file and that MR1, MR3, MR7 and MR11 keep the look of the line.
- Round 3b (the checks of the lead, 25 December 2026; last push `b0c294c`): `npm test` (468 tests) and `npm run build` pass. `floating.mjs` finds no loose part at
  MR1, MR2, MR3 and MR7 to MR11. `flicker.mjs` was run at MR2, MR3 and MR8 only (the others have the same code): what is left there are the stair walls and the escalator
  sides of the shared code (pull request 23) and pieces under 0.05 m2. **Not looked at in the game after the change** (rail at 1.3 m, posts 1 cm out of the mesh, deck lamps
  on every second rib): only the numbers of the tools. The deck lamps on weak devices were not seen at all.
- Open at the end of 25 December 2026: nothing of the lead's four lists is left in this look. The name boards of MR4 and MR5, which touched nothing, rest on the rail
  since issue 40. `STYLE` has four more keys for that: `vault` (inside of the vault), `bow`, `head` (upper part of the posts) and `floor` (of the hall), next to `squares`
  and `stairs`.
- Not checked: other devices than this Mac (no `npm run check:devices`, as asked), and the lowest level at every station.
