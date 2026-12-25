# Handover: the look of the Ampang and Sri Petaling Lines (job 9c, session B4)

Branch `lines-ampang-sri-petaling`, made from `origin/lines-kelana-jaya`, 25 December 2026. Round 1 and round 2 (the second round of "keep tuning") are both in
this page. Files: `src/stations/lines/ampang.js` (the old stations), `src/stations/lines/sripetaling.js` (the newer ones), five small files for stations that look
different (`ampang-pudu.js`, `ampang-bukitjalil.js`, `sripetaling-ioi.js`, `sripetaling-tamanperindustrian.js`, `sripetaling-puchongperdana.js`),
`tests/lines-ampang-sri-petaling.test.js`, this page. Stations with a file of their own keep it (Masjid Jamek, Plaza Rakyat, Hang Tuah).
Round 2 merged `roof-light` (the light inside is no longer blue) and, once, `lines-kelana-jaya` (the shared pieces `beams`, `columns`, `guide`, `fan`, `together`).

## Which station is which

The game has two looks to give, because the line was built in two steps.

| Look | Stations | Opened | Standing in the game |
| --- | --- | --- | --- |
| **Old** (`ampang.js`, `lines: ['AG', 'SP']`) | AG1 to AG18 and SP1 to SP18: Sentul Timur to Ampang, and Cheras to Sri Petaling | 1996 and 1998 | 12 raised, 13 on the ground. Hang Tuah and Sri Petaling are half below the ground. Bandar Tasik Selatan has an island platform. **Own file** (`codes` before `lines`): Pudu AG10 SP10 (`ampang-pudu.js`), Bukit Jalil SP17 (`ampang-bukitjalil.js`) |
| **Newer** (`sripetaling.js`, `codes: SP19 SP20 SP21 SP22 SP25 SP27 SP29 SP31`) | Awan Besar, Muhibbah, Alam Sutera, Kinrara BK5, Pusat Bandar Puchong, Bandar Puteri, Puchong Prima, Putra Heights. **Own file:** IOI Puchong Jaya SP24 (`sripetaling-ioi.js`), Taman Perindustrian Puchong SP26 (`sripetaling-tamanperindustrian.js`), Puchong Perdana SP28 (`sripetaling-puchongperdana.js`) | 2015 and 2016 | all 11 raised. Awan Besar and Bandar Puteri have an island platform; Putra Heights is a single-track end in the game |

The two lines are told apart by colour: the Ampang Line is orange, the Sri Petaling Line is maroon. All stations between Sentul Timur and Chan Sow Lin have both codes.

## What was looked at

Only looking, in Chrome: Wikimedia Commons categories of the stations (about 170 small pictures on seven contact sheets, about 30 of them closer). What is written below is read by eye.
Nothing was saved, nothing is in the game. No logos: names are plain letters. Street View was not needed: Commons has the halls and platforms, and the
streets in front of the stations are the job of the places, not of the line.

| Picture (Commons file) | What it shows |
| --- | --- |
| `Sentul Timur LRT Station concourse (220714) 02.jpg` | Old hall: white beams and a ceiling fan, steel gates with red wings, glass ticket office, pale floor with dark diamonds |
| `Sentul Timur LRT Station platform (220714).jpg` | Old raised platform: arched green steel trusses on blue columns, corrugated deck |
| `AG5 SP5 Sultan Ismail LRT Platforms 20230813 105723.jpg` | The same roof at Sultan Ismail, with a skylight strip |
| `AG05 SP05 Sultan Ismail LRT Station entrance view` | A big blue column, steel escalators, orange rails, a blue name band with a code box |
| `Bukit Jalil LRT Station concourse (220713) 01.jpg` | Old raised hall with orange-red steel trusses, red tiles, red-wing gates, grey ticket machines |
| `AG10 SP10 Pudu LRT Station entrance 20260624 142356.jpg` | Orange columns and orange ceiling, wide grey stairs |
| `Pudu LRT Station ticket machine ... (240204)` | Three grey steel ticket machines with a red frame, white tiled wall, pale floor tiles |
| `Cahaya station (Ampang Line) (exterior), Selangor.jpg` | Old ground station: a white box with a curved metal roof and wide eaves |
| `AG12 Miharja LRT Overall View 20221127 105628.jpg` | Old ground station: a long building with louvres, a blue name band, a shiny low canopy |
| `AG12 Miharja LRT Platforms 20221127 105313.jpg` | Ground platform: blue column with name plate, rust-coloured corrugated roof, white screen wall |
| `AG12 Miharja LRT South Concourse 20221127 110120.jpg` | Ground hall: steel gates, blue hanging sign, grey-blue and white floor tiles |
| `AG14 Pandan Jaya LRT Entrance B 20221127 104000.jpg` | Ground station: long two-storey building, curved roof, covered walk from the road |
| `SP20 Muhibbah LRT Platform 1 20231007 ...jpg` (five) | Newer platform: black floor, wide yellow tactile bands, red edge, curved dark ceiling with light strips, glass screens, maroon hanging signs |
| `Awan Besar LRT Station concourse (220713) 04.jpg` | Newer hall: steel gates with red wings, glossy dark floor, white wall panels, red-lit ceiling slot |
| `Alam Sutera LRT Station concourse (220713) 01.jpg` | Newer hall: long, dark ceiling with two rows of lights, white panels, yellow guide line |
| `Puchong Perdana LRT Station concourse (231124) 02.jpg` | Newer hall: gates, red panelled customer service office, glass |
| `Beneath iOi Puchong Jaya station.jpg`, `SP26 Taman Perindustrian Puchong LRT Exterior ...jpg` | Newer roofs: a big curved shell with red and white louvres, a steel arch with a red lattice, stairs under glass |

## What is typical

### The old stations (1996, 1998)

| Part | What the pictures show |
| --- | --- |
| Walls | White paint, some white tiles. **Blue** columns and rails (strong cobalt blue) at most stations; Pudu has orange ones, Bukit Jalil orange-red steel. Concrete screens with square holes on some platforms |
| Floor, hall | Ceramic tiles about 30 cm. Pale grey or white with **dark diamonds** (Sentul Timur, Sungai Besi), grey-blue squares (Miharja), salmon-pink (Sri Petaling, Pudu), red (Bukit Jalil) |
| Ceiling, hall | Nothing hidden: white-painted beams and a corrugated steel deck, or dark trusses, or orange-red steel tubes. Ceiling fans. A thin strip light |
| Gates | Stainless steel cabinets, a row of 5 to 7, each with **curved red wings** (flaps) |
| Counter | A ticket office beside the gates: a closed cabin with a glass window and a steel frame |
| Machines | Grey steel cabinets with a **red frame** on the upper part and a screen, three in a row at a white wall |
| Signs | Blue hanging boards, white letters. A blue name band on the building. A small orange box with the code at the edge |
| Platform floor | Grey tile, a wide **yellow** tactile strip at the edge, yellow and black diamond patches. The track bed is red-brown |
| Seats, posts | Plain steel benches near the columns. Round **blue** columns every 6 m or so with a name plate |
| Roof, platform | Raised: **arched steel trusses** (green at Sentul Timur and Sultan Ismail), a corrugated deck, skylight strips along the top. On the ground: a flat dark corrugated roof on blue columns with a skylight strip |
| Roof, street | Ground stations: a low white box with a **curved metal roof** and wide eaves (Cahaya, Cheras), or a long louvred building with a blue band and a low canopy (Miharja, Pandan Jaya). Covered walks with arched roofs lead from the road |

### The newer stations (2015, 2016)

| Part | What the pictures show |
| --- | --- |
| Walls | Tall **light grey and white metal panels** with thin joints, much glass. Red and maroon panels at the offices and the gates |
| Floor, hall | Big **glossy dark grey** tiles (about 60 cm), a yellow tactile guide line |
| Ceiling, hall | Dark charcoal metal panels, long light strips in two rows, a red lit slot over the gates |
| Gates | Stainless steel flap gates, 8 to 12 lanes, red wings, red LED text above |
| Counter | A **red panelled** office with a big glass window and a white ledge |
| Machines | The same grey and red cabinets as in the old halls, along a white wall |
| Signs | **Maroon** hanging boards with white letters (Platform 1, the way, the station). Green boards "Keluar / Exit". Tall narrow line maps on a stand |
| Platform floor | **Black** glossy tile, wide yellow tactile bands with diamond patches at the stairs, a red strip along the track |
| Seats, posts | Steel benches in front of glass screens. Escalators and stairs have glass sides with steel rails. Few columns on the platform |
| Roof, platform | A **curved, vaulted ceiling** of dark metal panels with hanging light strips, a skylight strip, a deep edge with a gutter |
| Roof, street | Big shells that people know from far: a curved roof with red and white louvres (IOI Puchong Jaya), a white steel arch with a red lattice (Taman Perindustrian Puchong), a white wing (Puchong Perdana). Stairs under glass roofs |

### Not known

Heights of the roofs and the size of each hall were not measured: the sizes in the files are the game's own, and the look comes from the pictures by eye.
Which stations of the newer line have which roof (louvres, arch, wing) was read from one or two pictures each: only Taman Perindustrian Puchong, IOI Puchong Jaya
and Puchong Perdana were seen from outside; the other eight get the plain vault. The three shapes are drawn from small pictures by eye: the arch spacing (24 m),
the number of louvre bands and how far the wing leans are the game's own numbers, not measured.

## What the game does today (before)

All of these stations share the usual hall (a grey room with white tiles) and the usual roof. Pictures of before and after are in
`check-results/lines-ampang-sri-petaling/` (not in git). "Before" is the look of `main`: the same game with the look switched off for that station.

## What was built

Both looks use the pieces of `parts.js`: gates, machines, counter, map, benches, `ends`, `stands`, and since round 2 `beams`, `columns`, `guide`, `fan`, `together`.
They draw the rest themselves. Since `roof-light` the light inside is no longer blue, so the colours below are the colours you see.

| Part | Old stations (`ampang.js`) | Newer stations (`sripetaling.js`) |
| --- | --- | --- |
| Boards | Blue, white letters. "Tiket · Ticket", "Ticket Office" | Maroon, white letters. "Tiket · Ticket", "Customer Service", and `led`: "Masuk · Keluar" in red |
| Hall floor | Warm grey tiles (`0xb9b5ac`) with a dark **diamond** in every other 2.4 m square (every 4.8 m on weak devices) | Big mid-grey tiles (`0x8a8d90`) |
| Hall ceiling | `beams` (white beams along and across, grey corrugated sheet between them, strip lights in every second bay) | Dark charcoal panels (`0x80868c`), two long rows of lights |
| Hall walls | White panel, **blue** steel frames and skirting, glass above the sill; blue door frames | Light grey panel, glass, thin steel posts, a maroon band at the top |
| Stair walls (`inside.stairs`, new key) | `0xc9d3df`, the trial value of the lead | `0x9ea2a7`: the trial value `0x6b6f75` looked too heavy next to the light walls |
| Columns | `columns`: round, **blue**, every 9 m along the middle of the hall, with a small plate with the name of the station (`plate: 'front'`). Each one stops people; 1.3 m stays free round gates, machines and stairs | none: the pictures show few columns |
| Guide path | `guide()`: the yellow path for blind people from every gate to the foot of every stair | the same |
| Fans | Four big ceiling fans in a row (two on weak devices), only where the ceiling is not open for the stairs | none: not in the pictures |
| Gates | `flap`, stainless, red wings, steel bars at the sides | `flap`, stainless, red wings, glass at the sides, and over them a **dark box on two rods with a red lit slot and red letters "Masuk · Keluar"**, on both sides |
| Office, machines, map | Closed cabin with a blue hood, grey machines with a red frame under a blue board, a map on the wall | Red cabin with a white ledge and a maroon hood, the same machines, a tall map on a stand |
| Platform | Grey tiles (`0xa09e97`), pale edge, yellow line, white wall with a **blue** stripe and a steel rail on blue posts, plank benches, yellow and black diamonds every 18 m | Dark tiles (`0x5a5e62`, black in the photos), a **red** edge, yellow line, low panel with a **glass** screen and a maroon rail, shell seats, yellow patches with dark diamonds every 18 m |
| Roof, raised | **Arched** roof of corrugated sheet on **blue** round columns, green steel arches every 18 m, a strip of glass along the top, lamps, a blue band along both eaves | One long **vault** over tracks and platforms: dark panels below, white ribbed sheet above, a strip of glass along the top, a maroon band at each eave, white ribs every 10 m, lights hanging over the platforms |
| Roof, ground | A flat dark corrugated roof that leans a little, on the same columns, two parts (before and after the hall); an island has a shallow V | (all newer stations are raised) |
| Bridge hall (ground) | The slab with a band in the colour of the line, a **curved white roof** with wide eaves and a blue band (as at Cahaya and Cheras) | — |

`ampang.js` exports `moreOf(look)` (columns, guide path and fans together) and `roofOf(look)` (the arched roof); `sripetaling.js` exports `roofOf(look)` (the vault). The five small
files use them. A look file may export named things (they are not read as looks); a helper file in `lines/` would be.

### Five stations that look different (round 2)

Each is a small file with `codes`: it takes the look of its line and changes what differs, as `kelanajaya-ampang.js` of B6 does. A file with `codes` goes before the look of the line.

| File | Station | What differs (all read from photos by eye) |
| --- | --- | --- |
| `ampang-pudu.js` | Pudu, AG10 and SP10 | **Orange** columns (`0xe39a4e`, dark feet), a ceiling of dark red-brown sheet (`0x8f3d2f`) with orange beams (`0xb8683a`), a salmon-pink floor (`0xcdb0a5`) |
| `ampang-bukitjalil.js` | Bukit Jalil, SP17 | Red-brown floor (`0xa8665a`, toned down after a look), beige sheet with orange-red beams (`0xc4573a`), a pale mint platform floor, a roof of **white cloth** (`0xf8f6ef`) on **orange-red** steel arches (`0xd9542d`), no green arches |
| `sripetaling-ioi.js` | IOI Puchong Jaya, SP24 | Silver roof sheet with **red and white louvre panels** (2.4 m wide, 4.8 m on weak devices) along both sides of the vault, in two groups |
| `sripetaling-tamanperindustrian.js` | Taman Perindustrian Puchong, SP26 | Silver roof with big silver-white **steel arches** every 24 m and two **red lit slots** along the underside (neither on weak devices) |
| `sripetaling-puchongperdana.js` | Puchong Perdana, SP28 | A white roof like a **wing**: the top is off the middle (`lean 0.55`) and the ends are lower (`droop 0.5`) |

### Triangles

Added to the usual station, normal devices, inside / outside: at most +3,066 / +972 (AG13, old raised). Largest sums: **AG13 +4,038**, Pudu +3,818, Taman Perindustrian Puchong
+3,788, Bukit Jalil +3,768. The other stations tested: Bandar Tasik Selatan SP15 +1,954, Miharja AG12 +1,452 (the usual ground roof is replaced, so the outside gets lighter by up to 1,300),
Muhibbah +2,798, Putra Heights SP31 +3,204, IOI +3,578, Puchong Perdana +3,268. Weak devices: at most +500 inside (SP15); the outside is 700 to 2,100 lighter. The rule was 5,000 and 1,500.

## What was checked

- `npm test` (474 tests) and `npm run build` pass. `tests/lines-ampang-sri-petaling.test.js` (9 tests): the newer look is for exactly SP19 to SP31 with no code twice; each station
  gets the right file (also the six with an own file); the budget (3,500 inside and 2,500 outside; on weak devices 1,000 inside and nothing outside; 5,000 and 1,500 in all);
  blue columns and diamonds only in the old look, maroon and the dark ceiling only in the newer one; old halls (and Bukit Jalil) have the yellow path and fans, also on weak devices,
  Pudu has orange columns, newer halls have the path and no fans; every roof is at least 2.9 m over the platform; the strip of glass is there and is left out on weak devices; Pudu orange ceiling,
  Bukit Jalil orange-red arches and cloth, IOI red and white louvres, Taman Perindustrian Puchong arches and slot, Puchong Perdana's top off the middle and Muhibbah's in the middle.
  `tests/lines.test.js` also tries every look file at one station of each kind and walks people through every hall.
- Looked at in the game, **before and after**, at "high", by day (11:00): Pudu, Muhibbah (halls, platforms, the gates with the red sign from the door and from the hall, the door), Miharja (ground hall and platform),
  Bandar Tasik Selatan SP15 (island hall and platform), Bukit Jalil (street, hall, platform), and the roofs of IOI, Taman Perindustrian Puchong and Puchong Perdana from above, from the end and from the street.
  By night (21:00): Muhibbah gates, hall and platform; Pudu hall, gates and platform. On "lowest": Pudu hall and gates; Muhibbah gates, hall and platform. From 3 to 6 m at the gates, the door and the columns.
  The sheet with before and after of round 2: `check-results/lines-ampang-sri-petaling/round2-before-after.jpg` in the worktree `.claude/worktrees/b4-pasar-seni-94ed8b` (not in git).
  Round 1: `before-after.jpg`, `night-and-lowest.jpg`, `island-and-end.jpg`.
- To switch between the usual look and the new one in the same game, without a second checkout: in the console set `game.stations.list[i].own = null` (and drop `inner` and `outer`
  with `game.stations.drop(s, 'inner')`), then `game.stations.need(s)`.
- The dev server finds a **new** file in `lines/` only after `touch src/stations/index.js` and a reload.

## Not checked, not done

- **Not run**: `npm run check:devices` (told not to), a phone, Safari and Firefox. Not looked at one by one: the other stations of the line; they use the same code and the tests.
- **Not looked at**: night for Bukit Jalil and the three roofs, "lowest" for Bukit Jalil (the roofs are simpler there), the guide path and the columns at Awan Besar, Bandar Puteri, Putra Heights and
  Bandar Tasik Selatan after round 2 (tests walk people through those halls, but nobody looked). The name plate on the columns is small (0.4 m by 0.08 m): it was counted in the model, not read in a picture.
- The colours and the shapes were read from small pictures by eye. The blue (`0x1d4e9f`), the green of the arches (`0x2f8f5b`) and the maroon are close, not measured.
- Seen in the pictures but **not built**: green "Keluar / Exit" boards (see below); louvred street buildings of the old ground stations (Miharja, Pandan Jaya); the salmon-pink hall floor of Sri Petaling SP18
  (one line in my notes, not enough to give it a file); the real roofs of the other eight newer stations (none seen from outside).
- The hall of a ground station is a bridge: the old look draws its roof and band, but the glass and the walls are the usual ones.

## Needed from the shared code

For B6 (`parts.js`) or C. Nothing here is needed for the pull request: the files work as they are.

1. **Green "Keluar / Exit" boards** (newer halls; round 1 asked, still open). A look cannot change the colour or the form of the exit board of the game. I tried a green board of my own over each door
   in `walls`, but the yellow "Exit / Keluar" board of the game hangs right in front of it, so I took it out again. C could let `signs.exit` of a look give the colours (green with white letters).
2. **A place for code that files of one line share.** The tactile patch (yellow with diamonds, ~12 lines) is in both files, and both look files export `roofOf`. A new file in `lines/` is read as a look. A sub folder
   (`lines/common/`) would not be, if the README says so.
3. **A `floor` piece with inlays** (squares or diamonds in a colour, every n metres, thinner on weak devices): about 10 lines here, many old halls will want it.
4. **Roof kinds** for `roof(kind, look)`: `arch` (trusses over a platform with a strip of glass) and `vault` (one shell over everything, with a gap for glass and a band at each eave). The two `roofOf` here are
   about 60 and 80 lines; the usual `vaultRoof` could take colours.
5. **The sign over the gates** (a dark box with a lit slot and letters): `gatesAndSign` in `sripetaling.js` is 25 lines. B6's `gates(look)` could take `sign: { text, color }` for all lines.
6. A way to put a code on the name band of the street front.

Done by B6 since round 1 and used here: `beams`, `columns` (with the name plate), `guide`, `fan`, `together`. Per station colour: a small file with `codes` works (five here).

## For `docs/NEXT.md`

- Old halls: louvred street fronts of the ground stations; the salmon-pink floor of Sri Petaling.
- Newer halls: the green exit boards (needs C); roofs for the eight stations without their own (need pictures from outside first).
- Pictures of the other stations of the line, one by one, and the real colours from a photo on a phone.
