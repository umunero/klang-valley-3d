# The look of the Shah Alam Line (SA) and of KLIA Transit (KT)

Job 9c, B3, branch `lines-shah-alam-klia` (cut from `lines-kelana-jaya`). Files: `src/stations/lines/shahalam.js`, `src/stations/lines/klia.js`,
`src/stations/lines/kliasalak.js` (round 3), `tests/shahalamklia.test.js`. Stations with a file of their own stay as they are: for these two lines that is only KL Sentral (KT1).

**Round 2 (25 December 2026, same branch and pull request).** `origin/roof-light` (PR 21) is merged: the blue light of the sky no longer lights what
stands under a roof, so a colour in a file is now the colour on the screen. The floors, the stone, the walls and the ceilings were chosen again by eye against
the photos. New: `inside.stairs` (the big walls round the stairs); the shared pieces `columns` and `guide` of B6 in the Shah Alam halls (white square
columns with a green exit sign, the dark path with dots); the dark strip on the platforms moved to just inside the yellow dots; round white columns with a
steel ring in the hall of the airport; a darker ceiling at the airport. The colours were chosen by eye next to the photos and checked with the shader as
pushed in `roof-light` (`materials.js` is not changed here), in a page that was reloaded first.

**Round 3 (25 December 2026, same branch and pull request): the shape of the roofs.** Looked at in photos of Johan Setia, Klang Jaya and Salak Tinggi (only
looked at, nothing taken). Shah Alam: the roof is no longer the same at both ends. The low end (−u) keeps the slope with the band of louvres; the high end
(+u) is a straight end wall under a **prow**: the sheet reaches 2.4 m beyond the wall and ends in a point, as in the photos (a steep dark roof that ends in a
sharp nose over the end of the platform). Salak Tinggi (KT4) has a file of its own now, `kliasalak.js` (`codes: ['KT4']`, the look of the line with another
roof): a long roof of grey standing seams over each platform that **rises and falls like a wave**, a crest at both ends and one trough between (one wave is
about 46 m long), an arch across the platform (2.4 m high at a crest), a thin edge, white round columns that reach up to the shell, long white lamps under it.
KLIA T2 (KT6) has no roof of its own: the six photos of it show only an indoor platform in the terminal (white columns, dark ceiling), nothing from outside,
so it keeps the deck of the line. The pictures of round 3 are in `check-results/lines/` (names start with `r3-`).

**A second trap.** After a jump the light of a hall comes slowly: pictures taken 20 s after the jump showed the hall of KT3 dark and brown (floor about 96), 9 s later
the same view read (161, 158, 153), as at KT4. Wait about 10 s in the place before you look at a hall, and look again when something seems dark.

**A trap when you look at colours.** After a jump with the console from a station below ground to a raised one, the light stays dim and yellow
(`game.world.underground`, `game.travel.inside`, `game.travel.room`). Reload the page before you look. For a while I took this for a bug in the shader
(a white wall read (82, 81, 77)): it was not. With a reloaded page, SA17 at 11:00 on "auto" reads about (207, 189, 167) for the floor `0xf6e0c8`.

## What was looked at

Only looking, on 25 December 2026: nothing was downloaded or copied into the game, and no logo is drawn. The photos are on Wikimedia Commons (the
numbers in brackets are the dates in the file names, year-month-day). About 170 small photos on contact sheets, about 40 of them again in a bigger size. These carry the notes:

| Station | File on Commons (without ".jpg") | What it shows |
| --- | --- | --- |
| Seksyen 7 Shah Alam (SA15, side platforms) | `Concourse of Seksyen 7 Shah Alam LRT Station 01`, `... View 01` | the ticket hall: floor, ceiling, columns, signs |
| | `People entering Seksyen 7 Shah Alam LRT Station via Fare Gate` | gates, counter, stairs |
| | `Platform 2 of Seksyen 7 Shah Alam LRT Station` | the platform seen from the other side: roof, wall, louvres |
| | `Seksyen 7 Shah Alam LRT Station from Pintu B bus stop (250719) 01` | the box from the street, the pier |
| Bandar Baru Klang (SA17, island) | `Bandar Baru Klang LRT Station concourse (260704) 01`, `faregates (260704)`, `ticket machines (260704)`, `information counter (260704) 01` and `02`, `escalators (260704)`, `entrance (260704)` | the whole ticket hall |
| | `Bandar Baru Klang LRT Station platform (260704) 01` and `03` | the island platform: roof, seats, side screens |
| | `Bandar Baru Klang LRT Station 03`, `05`, `outview (250329) 05` | the box from the street |
| Ten more (Kerjaya, BU 11, Johan Setia, Dato' Menteri, Kayu Ara, Stadium, UiTM, Klang Jaya, Bukit Tinggi, Bandar Utama) | the first two or three photos of each | from outside: all are built alike |
| Bandar Tasik Selatan (KT2) | `... ERL Station platform (211128)`, `track and station entrance (211128)`, `Linkbridge ... (211111) 01` and `02`, `concourse (211111)`, `Bandar Tasik Selatan station (ERL), Kuala Lumpur` | platform, roof, link bridge, the vault of the terminal |
| Putrajaya & Cyberjaya (KT3) | `Putrajaya & Cyberjaya Station (2022) - IMG 01` and `05`, `Putrajaya Cyberjaya ERL Station (221225)` | hall, platform, front |
| Salak Tinggi (KT4) | `ERL Salak Tinggi Station, Kuala Lumpur, Malaysia`, `Salak Tinggi ERL station at night (261002) 01`, `KK Super Mart outlet and corridor ... (250508) 02` | gates, entrance, corridor |
| KLIA T1 and T2 (KT5, KT6) | `KLIA Terminal 1 Station for KLIA Transit (2022) - IMG 01` and `02`, `KLIA6`, `KLIA2 ERL Station platform (211128) 01` and `03`, `Klia2 erl island platform signage` | hall, platform doors, signs |

The Shah Alam Line is open (photos from 2025 and 2026), so there is plenty to look at. **Only a guess**: sizes (everything "by eye", a person
or a seat as the ruler, good to about 20 %), the exact colours (a photo shifts them), the height of the halls, and what the real hall looks
like behind the gates (the game has one hall of 42 m for every station).

## Shah Alam Line (LRT 3): what is typical

All 20 stations are one design: a raised box on grey concrete piers next to the viaduct. The ticket hall is under the platforms. Seen at
Seksyen 7 and Bandar Baru Klang, the outside at ten more.

| Part | What it looks like | Sure? |
| --- | --- | --- |
| Floor of the hall | Large cream tiles, a joint every 60 cm or so. A wide dark-grey guide strip with dots (about 40 cm) leads from the gates across the hall | seen at both, sure |
| Walls | Plain white, a grey skirting. Along the long sides windows with grey louvres in dark steel frames; the corridors to the exits have glass sides and slanted steel braces | both, sure |
| Ceiling | A grid of white square panels, round lamps let into it. Flat, about 3 m high (guess) | both, sure |
| Signs | Hanging boards in cyan-blue with white words and arrows; green exit signs on the columns; a station name over the counter. Columns are square and white | both, sure |
| Gates | Low cabinets of brushed steel, the top slopes, rounded ends. Red three-cornered flaps, a pair for each lane, green arrows on top. A steel and glass fence at the sides of the row. A yellow and black label on the side of the first cabinet | both, sure |
| Counter | An open booth against a wall: red base with a thin cyan edge, white top, glass front in a cyan frame, a red band over it with the name of the station. 3 to 4 m wide | both, sure |
| Ticket machines | Two tall steel cabinets side by side at a wall, a cyan-blue front with the screen | one station, sure |
| Escalators and stairs | Steel, with clear glass at the sides. Plain steel rails on the stairs | both, sure |
| Platform floor | Cream tiles like the hall, a yellow dotted strip at the edge, a dark guide strip along the platform, a hand's width inside the yellow dots, on both sides of an island | Bandar Baru Klang, sure |
| Platform, island | One tall roof of dark steel trusses over everything. The underside of the middle beam is **cyan**, with long white lamps on it. Both sides are screens of horizontal white louvres from the floor strip up to the roof. At their feet a grey band with red warning words. Roof about 4.5 to 5 m over the floor (guess) | Bandar Baru Klang, sure |
| Platform, side | The same envelope on the street side: a wall of white panels with a cyan band along the top, a steel rail | Seksyen 7, sure |
| Seats | Stainless steel benches of three seats with a back, on round feet. On an island two benches stand back to back in a group in the middle | sure |
| Roof from outside | **Dark charcoal** standing-seam metal. It slopes up steeply at one end of the box, and in the slope there is a band of louvres. Deep dark eaves | ten stations, sure |
| Walls from outside | The foot of the box is mid-grey metal with a row of louvre grilles; above it white or cream with small square vents, and dark-grey cladding at the corners | ten stations, sure |
| Name | A lit board in cyan-blue with white words on the grey wall, at the height of the hall floor | sure |
| Piers and viaduct | Round grey concrete piers, a big hammerhead cross beam, the viaduct next to the box | sure |
| Ways to the street | Covered links with dark roofs and steel sides, escalators in the open | sure |

The line colour of the data is light blue (`#5bb4ea`). It is the colour of the signs, the machine fronts, the counter edge and the soffit
of the platform. Red (the counter, the flaps) is the second colour and it is not a line colour.

## KLIA Transit (KT): what is typical

Five stations in the game are drawn without a file of their own: Bandar Tasik Selatan, Putrajaya & Cyberjaya, Salak Tinggi on the
ground with two side platforms, and KLIA T1, KLIA T2 with an island platform. They are not alike. KLIA Transit shares them with the
KLIA Ekspres, so the signs are those of the Express Rail Link: **magenta** boards with white words. "KLIA transit" itself is teal (the line
colour of the data is `#139593`), "KLIA ekspres" purple. (The game has no Ekspres.)

| Part | What it looks like | Seen at |
| --- | --- | --- |
| Platform floor | Small light-grey ceramic tiles, a yellow-orange dotted strip at the edge, a few coloured tiles. The edge is a plain kerb, no doors, ballast tracks | Bandar Tasik Selatan, Putrajaya, Salak Tinggi |
| Platform roof | At Bandar Tasik Selatan: white round steel posts that lean, light struts, a pale ribbed metal roof. At Putrajaya & Cyberjaya and Salak Tinggi: a concrete deck with beams above the platform, dark soffit | all three |
| Platform seats | Not seen in the photos | (guess: steel benches) |
| Hall | A long hall, a bridge over the tracks. Floor of grey polished stone with a speckle; ceiling of narrow grey aluminium slats with round lamps; white columns; plain white walls, here and there brick-like cladding | Putrajaya & Cyberjaya |
| Hall, at Salak Tinggi | White tiles with black diamonds in the corridor; ceiling fans; shops with red awnings on one side; fluorescent lamps | Salak Tinggi |
| Gates | Steel cabinets with sloping tops, **red** flaps, green arrows. A small ticket office with a glass window beside the gates | Salak Tinggi, KLIA T1 |
| Counter | A plain office window in a wall, with a magenta band over it | Salak Tinggi |
| Airport hall (KLIA T1) | A ceiling of long dark slats (dark grey with a brown tone) with round lamps; white round columns with a steel ring at the foot; a floor of speckled granite with large dark triangles; a clock; gates as above | KLIA T1 |
| Airport platform | Glass doors in black frames with a steel header, magenta panels with white arrows between them; a yellow line on the floor | KLIA T1; KLIA T2 has a lower, open platform between white concrete columns with a glass balustrade |
| Signs | Station name on a magenta board, white letters, and a "Platform B, KLIA transit" board in teal next to the purple one of the Ekspres | all |
| From outside | Bandar Tasik Selatan: a white steel canopy over the platforms and the link bridge, and the big pale vault of the bus terminal next to it. Putrajaya & Cyberjaya: a long two-storey box, a concrete foot with a pattern of triangles, a band of windows, a thin flat roof with deep eaves. Salak Tinggi: low concrete buildings with a dark soffit | all three |

## What the game can and cannot show

- One hall for every station of a kind: the Shah Alam Line has the hall under the platforms (42 m long, 9 to 21 m wide), the KLIA stations a
  bridge over the tracks (10 m long, 16 to 29 m wide). The real halls of the airport are far bigger. The look is only colours, shapes, gates, counter, machines, seats and roof.
- Nothing with a logo or the words of a brand: boards have the name of the station, "Tickets", "Customer Service" and the like.
- The roof of the Shah Alam stations is an envelope of the platform. It has the prow at one end and the slope at the other (round 3); the side wall that
  leans and the band of coloured glass under the eave are not drawn. The roof of Salak Tinggi is a plain arch with a wave along it: the real shell is bigger and curls up at the ends.


## Shah Alam Line: what was drawn (`src/stations/lines/shahalam.js`)

One file for all 20 stations (`lines: ['SA']`). All are raised, so the hall lies under the platforms and the roof is one for all.

| Part | What the game shows now | From the photos |
| --- | --- | --- |
| Hall floor | Pale cream tiles (`0xf6e0c8`; the usual floor in cream). The dark path with dots, 40 cm wide (`guide()` of `parts.js`, B6): from every gate to the foot of every stair, straight, at right angles, around the columns | floor, guide strip |
| Columns | White square columns (`columns()` of `parts.js`), 0.6 m wide, in two rows along the hall about every 10 m, with a grey foot. Each stops people and keeps 1.3 m from gates, machines, the counter and the stairs: 8 at SA17, 7 at SA15, 3 at SA1. A green board "Keluar · Exit" (0.46 × 0.26 m) near the top on the two faces that look along the hall | columns, exit signs |
| Hall ceiling | One flat ceiling of white squares with round lamps. It stays open over the stairs, as the usual one does | ceiling |
| Hall walls | Long walls: grey metal seen from the street, white from the hall, up to the sill. Over it windows of grey louvres in dark frames, 1.8 m apart. The doors and the end walls are the usual ones. The big walls round the stairs are white too (`inside.stairs`, `0xe8e9e7`: a hair darker than the white of the louvre screens, so that the tests can tell them apart) | walls, the foot of the box from outside |
| Gates | Own: low steel cabinets with a sloping top and round ends, a red three-cornered flap against each side of a lane, a dark reader with a green arrow, a red mark on the other end, a glass fence at the sides. 40 triangles for a cabinet, a box on weak devices | gates |
| Customer service | The booth of `parts.js`: red base, blue frame, glass, red band with the words "Customer Service" and "Khidmat Pelanggan" | counter |
| Ticket machines | Two steel cabinets with a blue front and screen, a blue board "Tickets · Tiket" over them | machines |
| Platform | Cream floor, yellow dotted line, a dark dotted strip 1.2 m from each edge, just inside the yellow dots (it stops before the stairs), steel benches back to back on an island | floor |
| Platform, beside the street | White panels on a grey foot, a band in the colour of the line, a steel rail, and louvres up to the roof | side platforms |
| Roof | One roof over everything: dark charcoal standing seams, 1 m of eave all around, a slope with a band of louvres at the low end (−u), and a straight end wall with a panel of louvres under a prow at the high end (+u: the roof reaches 2.4 m beyond the wall and ends in a point), dark steel trusses under it (about every 9 m, from screen to screen), a beam in the colour of the line over each platform with long white lamps. It is 3.7 m over the platform at the eave and more than 5 m in the middle | roof from inside and outside |
| Screens | White louvres on a grey foot with a thin red line, along the outside of the outer tracks (island stations). With a side platform the wall behind it does this | island platform |
| Boards | Blue boards with white words (`signs`), a red board for customer service | signs |

The hall and the platform keep to the places the game keeps free for people: the gates stay inside the walls of the usual lanes, the strips lie flat
on the floor, and the columns keep 1.3 m clear of the gates, the machines, the counter and the stairs and stop people. The roof has no posts on the platform (the screens carry it, as in the photos). The usual
roof of this line is a vault, so the game gives no post places, and the benches can stand anywhere between the stairs.

**Cost.** The roof is lighter than the usual vault (about 1,300 triangles with its trusses against 2,000 to 3,000), but the columns and the dots of
the guide path add about 1,800 to 3,000 in the hall. Counted with `inner` and `outer` together, against the usual station (change in the last column; normal,
then weak devices; on weak devices the guide has no dots and the columns are plain boxes):

| Station | Usual (in + out) | Mine, normal | Mine, weak | Change |
| --- | --- | --- | --- | --- |
| SA1 (one platform) | 4,812 + 3,958 | 6,576 + 1,792 | 4,258 + 1,548 | −402 and −2,964 |
| SA15 (two platforms) | 7,042 + 4,168 | 10,080 + 1,684 | 5,958 + 1,528 | +554 and −3,724 |
| SA17 (island) | 5,292 + 4,262 | 7,656 + 1,984 | 4,732 + 1,628 | +86 and −3,194 |

The limit is 5,000 more (1,500 on weak devices): the largest change is +554 (SA15). The largest station is SA15 with 11,764 triangles in all, on normal.
The dots are the most of it (10 small boxes for every metre of path): `pattern: 'ribs'` would be about 2,000 triangles cheaper at SA15.

**Not the same as the real station, or not known:** the roof has the prow at one end and the slope at the other, but not the other folds of the real one (the leaning side wall, the coloured glass under the eave);
the columns are the shared square ones; the real green exit sign is a long board near the top, the game's is a small board on the two faces along the hall, and the map boards on black plinths beside the columns are not drawn; the escalators and the covered links to the street
(`shell.ways`) keep the usual look, so their roofs are pale and the roof of the platform is dark; the band of the booth says "Customer Service" and not the
name of the station; the blue of the signs is a guess from photos; the stairs are the usual ones.

## KLIA Transit: what was drawn (`src/stations/lines/klia.js`, `kliabts.js`, `kliasalak.js`)

`klia.js` is for the whole line (`lines: ['KT']`): KT3, KT4, KT5, KT6. `kliabts.js` (`codes: ['KT2']`) is the same look with another roof for Bandar
Tasik Selatan, which has a white canopy in the photos; `kliasalak.js` (`codes: ['KT4']`) the same with the wave roof of Salak Tinggi. KT1 KL Sentral has a file of its own (PR 5) and keeps it. All five stations stand on the ground,
with a ticket hall on a bridge over the tracks. Kept smaller than the Shah Alam Line, as asked: about as heavy as the usual station.

| Part | What the game shows now | From the photos |
| --- | --- | --- |
| Boards | Magenta with white words (`signs`, and the boards "Tickets · Tiket" and "Customer Service") | all stations |
| Hall floor | Light grey polished stone (`0xbcb8b3`). At the airport (KT5, KT6) big dark triangles lie in it, two rows along the hall | Putrajaya & Cyberjaya, KLIA T1 |
| Hall ceiling | Narrow slats along the hall with round lamps: grey aluminium; dark bronze (`0x8c806e`) at the airport | Putrajaya & Cyberjaya, KLIA T1 |
| Hall walls | White (the usual walls and windows in white). The big walls round the stairs have the same white (`inside.stairs`, `0xe6e9ea`) | Putrajaya & Cyberjaya |
| Airport columns | White round columns, 0.84 m wide, with a steel ring at the foot, beside the way to the stairs: two in a row across the hall, 4 rows at KT5 (8 columns) and 2 at KT6 (4). Each stops people; they keep 1.1 m or more from the stair rows. The guide path (arrow) leads around them | KLIA T1 |
| Gates | The steel gates of the Shah Alam file (`steelGates`): sloping steel cabinets with red flaps and green arrows | Salak Tinggi, KLIA T1 |
| Customer service | A plain office window in the wall, under a magenta band with the words "Customer Service" and "Khidmat Pelanggan" (`parts.js`, kind `window`: flat, made for the 1.2 m of the end walls of a hall on the ground) | Salak Tinggi |
| Ticket machines | Two kiosks with a magenta head, a blue board "Tickets · Tiket", a map of the line | |
| Platform | Light grey floor, yellow-orange line, steel benches, boards | all three |
| Roof | A flat concrete deck with beams under it, a dark soffit and a thin edge in the colour of the line (teal), on white round columns. The columns stand where the usual posts stand (`t.posts`), so the benches keep clear of them. At the airport the columns stand in the middle, two beside the stairs | Putrajaya & Cyberjaya, KLIA T2 |
| Bandar Tasik Selatan | The canopy of `parts.js` (`roof('shed')`) in white: round posts, light struts, a pale ribbed roof, an edge in teal | Bandar Tasik Selatan |
| Salak Tinggi | A shell of grey standing seams over each platform (`kliasalak.js`): an arch across, a wave along (crests at both ends), a thin grey edge, a light soffit with long lamps, the white round columns of the line reaching up to it | Salak Tinggi |

**Cost** against the usual station (inner + outer triangles; normal, then weak devices):

| Station | Usual | Mine, normal | Mine, weak | Change |
| --- | --- | --- | --- | --- |
| KT2 | 5,264 + 2,526 | 5,288 + 2,238 | 4,326 + 1,918 | −264 and −1,546 |
| KT3 | 5,142 + 2,526 | 5,262 + 2,014 | 4,300 + 1,726 | −392 and −1,642 |
| KT4 | 5,214 + 2,526 | 5,284 + 2,654 | 4,324 + 1,822 | +198 and −1,594 |
| KT5 | 3,924 + 1,826 | 5,231 + 1,442 | 4,042 + 1,298 | +923 and −410 |
| KT6 | 3,554 + 1,762 | 4,668 + 1,378 | 3,566 + 1,234 | +730 and −516 |

**Not the same as the real station, or not known:** no glass doors at the edge of the platform of KLIA T1 (the game has no such piece, and the trains
would have to open them); the columns of the airport hall are few (8 and 4), the real hall has many more, about 1 m wide with panel joints, here 0.84 m and smooth;
the hall is 10 m long for every station, the real ones at the airport are far bigger; the roof of Putrajaya & Cyberjaya is drawn with the same deck as
KLIA T2 (its photos show only an indoor platform, so nothing is known about a roof); the posts of the canopy
at Bandar Tasik Selatan do not lean; the "triangles" at the foot of the real halls (a pattern in the concrete) are not drawn; the colours of the stone
and of the bronze are guesses from photos; "KLIA Ekspres" does not exist in the game, so there is no purple board.

## What was checked

- `npm test` (479 tests) and `npm run build` pass. Never `npm run check:devices`: the lead does it.
- `tests/shahalamklia.test.js`: weight of every kind of station against the usual one (normal and weak), the parts that mark each look (flaps, booth,
  magenta, bronze, dark triangles), the roof over the heads, trusses, screens, columns where the usual posts stand, seats clear of the columns; round 2:
  the dark strip on the platforms (0.95 to 1.45 m from a track edge, none inside the stairs), the airport columns (steel ring only at KT5 and KT6,
  place, 1.1 m beside the stairs, solid, people can still walk, white at the top), the colours of the walls round the stairs; round 3: the prow (the roof reaches
  further at +u than at −u), the wave of Salak Tinggi (crests, height, the heads of the columns under the sheet).
- By eye, in the running game, after the merge of `roof-light` (the page reloaded before each look): SA17 by day (hall, counter, gates, booth,
  platform), SA1 by day (street, platform, roof, hall, gates) and by night, SA17 on "lowest" (hall, gates, platform); KT3, KT4, KT5, KT6 by day (hall,
  gates, platform, street). Each time 3 to 6 m away, next to a photo. Round 1 looked at SA17, SA15, KT3 and KT5 by night, before `roof-light`.
  Round 3, by eye: SA17 from outside (both ends, the side, from above) and from the platform; SA15 by day and by night (hall, platform, roof, both ends,
  from above); KT4 by day (platform, roof, hall, both ends, from three sides), by night and on "lowest"; KT2 by day (street, platform, roof); KT3 by day
  (street, hall, gates); KT5 by night (hall, platform, roof). Pictures: `check-results/lines/` (not in git).
- **Not checked:** KT2 and KT3 at night, KT2 on "lowest", the other 17 stations of the Shah Alam Line (only by the tests), KT3, KT5 and KT6 on "lowest", KT6 at night,
  SA17 at night (my first night pictures were day: the sky does not change while the free camera is on), the phone, Safari and Firefox,
  `npm run check:devices`, a ride in a train past these stations. The real stations were never visited: all from photos.

## Needed from the shared code (wishes, nothing was changed there)

- `columns()` has no way for a sign on the faces that look along the hall: the Shah Alam file draws its green exit signs by hand
  (`t.boards.add(..., t.part('exit'))` in `more`). An option like `sign: 'exit'` would do. The `plate` option puts a board on the face towards +v only.
- The airport columns of `klia.js` are drawn by hand because `columnSpots` puts a row at fractions of the hall width and one column for each `every`
  metres of a hall of only 10 m; the clearances of `blocks()` (gates, machines) are better than my check for the stairs only. A `rows` option with metres
  (not fractions) would let `klia.js` use `columns()`.
- `shell` tools do not know which station they build. A line file cannot give one station its own roof, so Bandar Tasik Selatan and Salak Tinggi each needed a file of their own
  (`codes`). A `t.station` (the code) in the tools of `shell` would do. It would also let the roof show the name of the station (the screens of the Shah Alam Line carry
  it in red letters).
- At the stations of a `vault` style (all of the Shah Alam Line) `t.posts` is empty: the game gives no places for posts and the benches can stand anywhere
  between the stairs. A look with its own posts has to keep the benches away by itself. The README says "the usual posts": a line about vaults would help.
- `stands.board` (`parts.js`): on an island the advert is only on one side, so the other side is a black board. Both sides would be better.
- `README.md` says `shell.high` can be a function, but `rooms.js` takes a number only.
- The dev server in `--mode still` does not see a new file in `src/stations/lines/` until it is started again (`import.meta.glob` is read at the start).
- A gate with a sloping steel cabinet and red three-cornered flaps (`steelGates` in `shahalam.js`, also used by `klia.js`) could become a kind of `gates()` in `parts.js`.
