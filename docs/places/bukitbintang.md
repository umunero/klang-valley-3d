# Bukit Bintang (MRT KG18A, Monorail MR6) and the crossing around it

Built on 25 December 2026 from the study in [docs/handover/bukitbintang.md](../handover/bukitbintang.md) (24 and 25 December 2026).
Code: `src/stations/bukitbintang.js` and `src/stations/bukitbintang/` (one file for each place, `look.js` puts them together), the
entry `bukitbintang` in `shared/stations.js`. Fahrenheit 88 with Starhill, Pavilion and Sungei Wang were first built by helper
sessions, one for each. The builder looked at every result in the game before it went in.

**The monorail station** (roof, underside of the deck, the two street stairs, the road below it, the columns) was built later on 25 December
2026 on the branch `bukit-bintang-monorail`, with the `shell` of the shared code (session C, `src/stations/README.md`). Code:
`src/stations/bukitbintang/shell.js`; test: `tests/monorail.test.js`. For the road under the track the place was looked at again in Street
View (SV2).

The builder did **not** look the place up again and watched no video. Sizes, colours and places are those of the handover. It took
them from Street View, videos and photos, and marks every number: **[M]** measured in several pictures, **[R]** read off a picture
by eye, **[G]** a guess. Photos, videos and map data are only for looking. Nothing of them is in the game or in the repository. All
pictures on screens and boards are painted by us. Names are plain letters, without logos.

## Sources

All are in chapter 15 of the handover, with the minutes to look at. Dates are the dates of the picture.

| Short | What | Date |
| --- | --- | --- |
| H | The handover itself: sizes, places and colours of every part, each with [M], [R] or [G] | 24 and 25 December 2026 |
| SV | Google Street View of the streets, the bridges (9 cameras, 302 readings) and the monorail | May and June 2024; the bridges also August 2025 |
| SV2 | Google Street View again on 25 December 2026, with the satellite view: the road under the track north of the crossing, the underside of the deck from the Sungei Wang road at z 1310, the east hall (ceiling, gates) | May and June 2024; the hall August 2025 |
| V1 | Video `FbHauh5I8aA`: along Sungei Wang, the lane and Redland, the screen of McDonald's, the corner of Lot 10, Fahrenheit 88 | 22 and 23 December 2026, the newest |
| V2 | Video `tp7C1zGHAPE`: fountain, Starhill, Fahrenheit 88, Pavilion, the crossing, Lot 10, the red board from below, entrance A | 7 June 2026 |
| V3 | Video `cPDGcFQH-Zw`: a ride; both platforms, the food houses from the train, over the crossing | 31 May 2026 |
| V4 | Video `FG-e_MfhKSM`: the whole way on the bridges, door to door | 6 December 2026 |
| V5 | Video `d6GFPoF8gLM`: the station outside and inside, the track from above, the east hall, the walkways | August 2026 |
| V6 | Video `QcU9qGSqA6I`: Starhill and Fahrenheit 88, the stones before Starhill, Pavilion's east side, Pintu D, the square of Lot 10, the crossing with the red board, WOLO | 15 August 2026 |
| V7 | Video `d-D8xe8sRhU`: the canopy of Fahrenheit 88, Pintu D with the painted wall of Lot 10, Starhill | 20 December 2026 |
| V8 | Videos `gRlbBJZUwHI` (the box of screens before Lot 10) and `04kOBPm5E3A` (the screen of Redland at night) | 15 and 7 December 2026 |
| X1 | [Photo of the whole crossing from the roof of Lot 10](https://commons.wikimedia.org/wiki/File:Bukit_Bintang_crossing_20260825.JPG) by Ahmad Ali Karim (Commons, CC0) | 25 August 2026 |
| X2, X3 | Photos of it [from the roof of Lot 10](https://commons.wikimedia.org/wiki/File:View_from_Lot_10_-_Forest_in_the_City_to_Bukti_Bintang_junction_1.jpg) and [from the monorail station](https://commons.wikimedia.org/wiki/File:Bukit_Bintang_junction_in_2024_2.jpg) by Renek78 (Commons, CC0) | 4 October 2024 |
| P | The photos named in chapter 15 (Commons, KL Walk Guide, Wikipedia and others), among them the painting beside the stairs of Sungei Wang | 2021 to 2026, the day is on each page |
| Map | The map of the game (`public/data`) and the lines in `shared/stations.js` | as in the repository |

Many photos are old. Signs, screens and paint change. The table "What changed over the years" in chapter 15 of the handover says what
stood when. Where a part is built after a December 2026 picture, that is the look of today.

## How to read the tables

*Matches*: what is as in the sources. *Still differs, and why*: what is not, or what nobody could know. Places and sizes are within
1.5 m unless the handover says better. "Weak" means the levels "low" and "lowest".

## The walkways

The letters A to I are those of chapter 6 of the handover. The code is `bridges.js`; the lines are the `links` in `shared/stations.js`.

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| A, east hall to platform B | H 6.3, V5, V4 | The place and the 3.3 m width. Cream steel frame with one slanting bar to every field, grey panels below, flat roof of grey ribbed metal with a pale edge, lamps. Heights: 6.4 m over the street at both ends | **Level.** In reality there are 10 steps down inside (1.7 m). The hall floor of the game lies about 2 m too low, so the steps cannot be put in (see "Needed from the shared code"). Column heads and the beams that bend with the stairs: not built |
| B, platform B | H 6.3 | The meeting point of A, C and D at (14.2, 1342.2) | Loose ends of beams were seen there on 25 December. Not looked at again |
| C, up to Lot 10 | H 6.3, V4, SV | 13 steps up (2.1 m), landing, a cream block that climbs 2.6 m with one narrow flight of 16 steps on each side, white sides, round roof; the U-shaped stairs of the map at (27.4, 1336.3) are gone (they do not exist in reality) | The red arch "Welcome to Lot 10" at (23.4, 1336.8) is not built. What lies behind the dark openings in Lot 10's wall: not known |
| D, over Jalan Sultan Ismail | H 6.3, V4, SV | Round roof of cream plastic in pieces, a low flat roof of bronze glass where the monorail passes (x −5 to 4), low walls with two pipes, 4 steps at the east end, a green band with the name | Height 5.8 m (real 6.1). One round concrete column with a head stands at (4.5, 1346.5); the measured one is at (0.3, 1347.7). The brown ribbed double column at (−16, 1355.5) is not built |
| E, up to the west hall | H 6.3, V4 | The ramp now ends at the real south exit of the west hall (−25.2, 1323.7), so the hole and the bare beams are gone. White-cream beams, a nearly flat peach roof, long lamps under it, one blue column with its head at (−20.2, 1338.8), the lift beside it (pale metal, dark fields to the street, black foot) | The ramp is almost level (5.8 to 6.1 m). The real one climbs about 1.5 m (5 %), and its hall is 2 m higher. The real ramp has three blue columns, the other two are not coloured here. The cable tray along it is not built |
| F, end at Sungei Wang | H 6.3, V4, P | Level to a cream wall with a brown-framed double door and the name. **Below it: no bare ramp any more**, in its place a dark staircase 4 m wide, 12 steps up 2.0 m, a landing and a second brown-framed door in a box, low dark walls with steel rails, three black stone balls at the foot. Beside it our own painting of faces in red, blue, orange and white on the old house, 8 m long | The number of steps is not known. The rail is not curved round the first blue column. The painted piano keys and pond on the ground are not built. How the lower door joins the lobby: not known, ours has a warm room behind it. The painting is **not** a copy: the faces, their colours and places are ours |
| H, the street stairs of the station (C in the east, A in the west) | H 6.3, V2, V5, SV | Built with the station, see "The monorail" below. Both go down to the north. Bridge from the hall, landing, stairs, one round ribbed roof over all of it (C silver `#a3a9b3`, A pale `#c3c9cc`), a thin cream post every 3.4 m, green front with the name at the foot, a white round column with a T head under the landing | The feet stand at z 1277.3 (C, real 1278 to 1280) and z 1288.9 (A, real 1283: 6 m too far south, the doors of the shared hall cannot come closer than u = 16). Real C has three flights with two landings, the game one flight. Not built: the round grey platform with the thin white canopy on four posts at the foot of C (first post (−6.8, 1274.5)), the portal of A with the dark band "BUKIT BINTANG" and the light blue board (a green front with the name stands there) |
| I, level bridge into Lot 10 | H 6.3, V5 | Green frame with the word "Welcome", white ceiling, grey floor | 6.4 m wide (real 6.5 to 7.4, 9 to 10 at the wall). The roller shutter is built, rolled up (the size of its drum is a guess). The red "Lot 10" under its edge: not built, its size is not known |

## Lot 10 and the ground before it

Code: `lot10.js`, and for the north front `lot10door.js` with its pictures in `lot10pictures.js`. All heights H of chapter 5 of the handover (y = H + 48.8).

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| The steps on the south side | H 5, V2, V6 | Open walk below with white round columns, white edge of the first floor, red strip, green steps with salmon pink bands, dark terrace with plants, the green band of the roof on round columns | The front stands on the outline of the map. That is 3 to 6 m west of the real wall of the steps, and the columns of the roof band stand 1.1 m in front of the real line. We kept the map, so the guide and the walls agree with it |
| North front, across from Pintu D | [H 5.5](../handover/bukitbintang.md#55-north-front-to-jalan-bukit-bintang-measured-on-28-december-2026), V1, V7, a photo of 30 October 2021 | Built new on 28 December 2026 (`lot10door.js`, `lot10pictures.js`), because the owner saw that it is not flat. Between a wall with a painting and a tall pier it bends back to a bay, 16.4 m wide and 5.7 m deep. There: two round columns, left a curved shop of brick with striped awnings, right a curved shop of glass with a round kiosk, and at the end the door of the mall in a pale frame, with a screen, lines of light and the letters "Lot10". The floor goes in without a step, and one can walk 8.5 m into the mall. Over the passage the green canopy with its lines of light. Beside the bay the round glass tower, over all that panels, the black board and the big screen | Good to about 0.5 m, the columns to 0.4 m. The straight wall stands 7.3 m from Pintu D since 26 December 2026, as in two photos of 2017, 3.4 m further back than on the map (`TURN` in `lot10.js`, `corners` in the entry). All pictures are ours, without logos. What is in the shops and at the end of the way behind the door is made up. The floor is the pink granite of the passage, in the videos it looks beige. The green nets of December 2026 over the tower and the corner are not built |
| West side | H 5, SV, V1 | High shop windows, folded white metal with a broken upper edge, the wide green band with two red lines all round, the ISETAN board, the name LOT 10 in red bent round the corner, bushes on the roof, a field of windows with silver blinds further south | The shop windows are two pictures of ours, each also mirrored. The shops behind them are not the real ones. The west side is still the line of the map |
| The corner at the crossing | H 2, 5.4 | The corner as it was until June 2026, **chosen by the owner on 25 December 2026**: a glass front of four rows of panes, 8.8 m over the street, on the round part (about 20 m); a white square column at its north (left) end; a wide flat dark grey canopy band over the glass (2.5 m out, 0.4 m thick; 3.8 m until the corner moved away from Pintu D); above it the white folded metal, 9.2 m over the street here and 5 m along the west side; then the green with the two red strips. The metal begins beside the round glass tower of the north front | **The real corner looks different now, and ours is like this on purpose.** Since October 2026 the real front has hoarding, and in December white cloth and cream panels with a line of light (V1, 22 and 23 December 2026). Nobody has a picture of the finished corner. We built none of that: no hoarding, no cloth, no cream panels, no line of light. The glass is a picture of ours (the shops behind it are made up); pale steel posts stand between the pieces (not on weak devices) |
| The glass tower behind the food houses | H 5 | Round tower of blue glass, 33.6 m, strong blue and pale rows in turn, a band round the roof | The round green top on the roof is not built |
| Wavy canopies, big grey roof, kiosk, palms, cube | H 5, V8 | Cream canopies on round grey columns (one bow for each column), dark glass screens beside them, the foot of the big grey roof on one column at Jalan Walter Grenier, the police kiosk with dark blue boards, royal palms, the cube of screens on one edge in a round piece of grass | The canopy columns stand where the footpath of the map is, 2 m west of the real ones. The pictures on the cube are made up. The ground there is about 2 m too high (shared data) |
| Glass house of PAYGOPLUS and hedges | H 5 | White frame, glass, screens in a dark frame, the name, a grey block at the south end; hedges at the kerb and before the food houses | The depth of the house (3 m) and the pictures on its screens are made up. The low wall before it is not built. At the kerb the hedge has gaps at the painted columns: the road of the game is closer there than the real one |
| Not built | H 5 | | The arched roof house. The flat canopy over the square. Flagpoles and white ribbed tubs |

## The monorail: track, deck, columns

Code: `shell.js` (roof, underside of the deck, the two street stairs), `deck.js` (ends, bands, boxes), `track.js`, and the entry `bukitbintang`
in `shared/stations.js` (exits, road, columns). The station draws its roof, deck and stairs itself; its columns beside the track are left out.

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Roof of the station | H 7.3 and 7.6 [M], V3, V5, SV2 | A low shell of dark grey ribbed metal (top `#97999b`, edge `#3f434c`), 71 m long (−33.6 to 37.5 along the platform), 18.3 m wide at the fronts and 23.5 m in the middle, the side 2.4 m (3.0 m at the fronts) over the platform, the ridge up to 8.4 m. Under it pale ribbed sheet (`#d9d8d2`), white bows every 6.5 m on slanted round posts in pairs (red below, cream above; the feet stand on the platform two thirds of the way from the back wall to the track, each in an orange cage, and the posts lean out over the wall, as in photos 28, 60 and 71 to 73 of the Commons category of the station), long lamps, a pale line along the west half | The curve over the track is an arch of 8 to 10 pieces. The real roof has small trusses between the bows (not built). The ridge height is read off pictures [R], ±0.5 m. The seams across the track are texture, not shape. Weak devices: fewer pieces, one cream post in place of two colours |
| Underside of the deck | H 7.3, SV2 (Sungei Wang road, May 2024) | 61.2 × 18.6 m (−28.5 to 32.7 along the platform, so 2.1 m north of the middle of the hall), a spine of dark brown-grey 7 m wide, 15 ribs 0.5 m wide every 4.38 m rising to the outer edge, square lamps, a cream line along the rim | The hall is 2 m too low in the game, so the whole underside hangs 2 m too low. The real ribs are a little curved |
| Columns | H 7.2 and 7.6, SV2 | The three columns inside the two long boxes stay. The round columns beside the track that the shared code draws are left out (`legs: false`). Seven columns of the track and five of the station stand where Street View shows them (`columns` in the entry); two inside the station are taken out. A white round column with a T head carries the landing of each street stair, and one more stands in the middle of the long bridge of A | The column of A's bridge is a guess [G]. **Not built:** the three painted columns east of the station, at (1.8, 1294), (4.5, 1302.2) and (7.6, 1311.7), and the flat square canopy of Lot 10 that they probably carry |
| The road under the track | SV2 (May and June 2024), satellite view, H 7.5 | Jalan Sultan Ismail north of the crossing: the west carriageway (3 lanes) goes **north**, the east one (2 lanes) goes **south**, 5.3 to 5.8 m east of the axis of the track, with a narrow median with the columns. The roads along Lot 10 and Sungei Wang move as far as 7.9 m east (the corner with Jalan Bukit Bintang slides along that street). Eight roads are one-way (`oneway`). Things beside them moved with them: the cube of screens (0.8 m), the second pier of the bridge, two hedges, a pole of the traffic lights (now in the median) | OpenStreetMap has both carriageways going north; the arrows on the lanes and the cars in Street View say otherwise. Places are good to 1.5 to 2 m: measured in pictures from the street, not on the ground |
| Red board under the beams over the crossing | H 7, V2 (6:55), V6 | 23.7 m long, 1.9 m high, 0.6 m thick, black frame, half round black ends, dark red with white words on both sides, lit at night | The west side of the board in 2026: not known |
| Net walkway between the beams | H 7, V5 (0:47) | A strip 3.1 m wide, from (−19.25, 1282) just north of the station to (−44.9, 1205), over the crossing | From above it looks like a smooth plate, not like a net (there is no cut-out material in stations). How far it goes south in reality: not known. The shared code draws no walkway along the rest of the line |
| The two columns of the crossing (K0, KN) | H 7, V8 | A black coat, a black head under the beams and a cube of screens on each | They stand on the real columns now (K0 at (−27.8, 1253.2), KN at (−40.8, 1213.8), moved in the entry). The pictures on the screens are made up |
| Both ends of the deck | H 7, V3, V5 | Cream bands with a bow below, a green plate with the name in the middle, white plates up to the platforms. The platform ends are open now (a skirt of white metal, grey mesh, pale green glass) and no longer white tubs | The bands sit 2 m too low because the hall is 2 m too low. The colours change over the years (white 2017 to 2018, green 2020 to 2024, cream since April 2026): cream is built |
| Two long boxes in the planted strip | H 7, V6 | Cream yellow, a bright green north end, adverts | They stand beside the road where it really is now. Not looked at again from the street by night |
| The rest of the line | H 7 | Not changed by this work | The recess, rails and brackets on the beams, and the columns of the line further away: see "Needed from the shared code" |

## Sungei Wang

Code: `sungeiwang.js` (a helper built it from chapter 8 of the handover; the builder read it all and changed the emblem).

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| The front along Jalan Sultan Ismail | H 8, V1 (16:00 to 19:24), SV | The coloured triangles with the name, the orange portal, the gold wall with plates of holes and the big screen (15 × 10 m), the pale green tower over the main entrance with seven steps, a small gold wing, the dark wall of a steel grid with lit boards. Heights ± 1.5 m | The size of the screen is **not sure**. The picture on it is made up. The emblem on the tower is a plain letter S in a ring, not the mark of the mall (no logos) |
| The covered way | H 8, V1 | Roof of dark ribbed metal with a strip of glass, 13 white columns on grey stone feet, a curtain of lamps, a planted bed with shrubs and palms and steel posts before the main entrance, rafters (built only when somebody is near) | The columns were green in 2019 and are white-grey since 2024: white is built |
| Not built | H 8 | | The taxi lay-by. The red-brown pavement. The north end (steps, blue columns, a 7-Eleven). The boards of Gate A and B. The white cloth roofs south of the mall. The side towards Jalan Bulan |

## Fahrenheit 88, Starhill, Pavilion

Code: `fahrenheit.js`, `starhill.js`, `pavilion.js`. Pavilion and Fahrenheit 88 are far from the station. Near parts load only within 330 m (high), 240 m (medium), 150 m (low) and
100 m (lowest) of it, so on the weak levels these two places have their far parts only.

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| Fahrenheit 88 | H 9, V2, V6, V7 | The round corner (11.8 m) with the curved screen (35 m long, bent), the red name, the dark tower of 54 m with pale ribs, the white flats of 81 m behind it, the long glass canopy with big red letters, the banded block at the west end | The three low round steps, palms and lamp posts are not built. The pictures on the screen are made up. The screen did not exist before June 2024 (older photos show flat boards) |
| Starhill | H 10, V2, V6, V7 | Warm glass shops below, two round white plates like the brims of a hat, the name in white letters, above them the crystal of tall narrow triangles of dark glass and pale pleated panels with a broken top edge | The chessboard stone before it, the steel frame with sky behind it and the big standing letters are not built. The two small pavilions (Sephora, Coach) are plain boxes. Before 2019 the folded skin came down to the ground: not built |
| Pavilion | H 11, V2, V6 | The corner of the tall tower with golden fields and the very large screen, two flat canopies, two blocks with upright fins and the names in plain letters, the high glass gate between them with its roof and name, the long wall of grey stone with 11 shops (each with its own band and name board), the crystal fountain | The passage "CONNECTION", the pale strips and the black round stone on the ground, the curtains of lights and the trees are not built. The long wall is a thin skin before the block of the map. The width of the gate (12 or 17 m) is not sure |

## The crossing

Code: `shared/crossing.js` (the crossing itself, all of it numbers) and `src/world/crossing.js` (draws it), `corners.js` (what stands on its corners and islands), `crossing.js` (the houses and
the traffic lights), `look.js` (the pictures), `street.js` (hedges, railings, lamps, Jalan Alor).

On 29 December 2026 the owner stood on the crossing and saw that it is not like the real one in front of McDonald's. Until then its stripes came from the footpaths of the map and its kerbs from the
streets of the map. Now all of it is built after three photos from above (X1 to X3), see [H 12.1](../handover/bukitbintang.md#121-the-crossing-measured-on-29-december-2026). Where they differ the newest one counts.

| Part | Source | Matches | Still differs, and why |
| --- | --- | --- | --- |
| The streets, islands and kerbs | X1, X2, X3 | The strips between the two halves of Jalan Sultan Ismail: the one in the north ends 10 m before the place where ours ended, the one in the south has a round end where people wait. The islands in front of Plaza Redland and of WOLO with the lanes that turn off to the left behind them. Kerbs in black and white, low where people cross, gutters of pale concrete | Right to about 0.1 m against each other, what is 25 m further away to about 0.5 m. McDonald's terrace with its steps, plants and grey wall is not built: our pavement ends at its lowest step |
| The yellow stripes | X1, X2, X3 | People cross on all four sides, along both diagonals and over the two lanes: 97 bars, each where the real one is: on the four sides along the street, on the diagonals square to the way. The outer bars have a red round end, like French fries in ketchup. Where the diagonals meet lies the light grey field with the white walking figure | In October 2024 the diagonal to Lot 10 was two bars longer: the pavement there was made bigger later. Ours is as in August 2026 |
| All other paint | X1, X2, X3 | White lines around the islands, the hatching in front of Plaza Redland, stop lines, arrows, lanes. Three red places where motorbikes wait. Red strips with two yellow lines where nobody may stop. White figures where people wait, two blue squares where one takes a picture, five short bars in yellow and red in front of McDonald's | The word and the motorbikes on the red places are made of straight lines. Weak devices go without the small pictures. Not built: three more short bars on McDonald's terrace, yellow stars and round marks in front of Plaza Redland, a red field on the pavement of Lot 10 |
| What stands there | X1, X2, X3 | Four black lamp posts with four arms, white tubs, rows of low posts, beds of sand with dark red bushes, fan palms and green bushes on the strips, hedges with white and blue banners | Good to about 0.5 m. Not built: the wires on the lamp posts, two low posts in front of WOLO, the yellow signs, the orange and white barriers, the place to park behind the hedge of WOLO. The house of McDonald's was a building site in August 2026: ours is as in December |
| McDonald's | H 12, V1 (21:06), V6 | A round house of two floors of gold glass, one giant curved screen three times as wide as high, the names on the front, the board of a shop at the right end | The picture on the screen is made up. In August 2026 the frame was empty, in December it had the giant screen: the December look is built |
| WOLO | H 12, V6, V8 | The foot of brown brick with high round arches, above it a tower of black glass with three red screens of 7 × 9 m at the corner, the name boards, the hotels beside it | The pictures on the screens are made up |
| Redland (before Yayasan Selangor) | H 12, V1, V8 | Ten floors of pale concrete with thick ledges, the very big dark screen over the upper floors, golden arches with green shining panels at the foot, the name on the roof and on a board | The screen is dark in the game. The real one shows pictures at night (V8): not built. The old name board is gone |
| The red tower behind McDonald's | H 12 | A pointed roof, 16 bands | — |
| Traffic lights | H 12, X1, X2, X3 | Ten grey posts where the real ones stand, two of them with a curved arm over the street | The three small ones at the lanes that turn off are not built, nor the numbers that count down. The lamps change by the clock of the city (`KIND.signal` in `src/world/materials.js`), the two roads in turn. The times are those of `src/life/signals.js`. With cars switched on again, the posts of the city would stand beside these |
| Pintu D (entrance D of the MRT) | Two photos of the owner, H 13, KL Walk Guide | Built new on 26 December 2026 (`pintud.js`), after a plan that the owner approved: one long house of dark glass with leaning fins from the end of the stairs to the lift; the opening (4 m) in grey metal in the long side, **facing Lot 10**; before it a high floor (0.6 m) whose edge people sit on, four steps at both ends; the door of the lift in the end towards Pavilion, a ramp with one turn up to it; a lower glass roof on steel beams over all that; the white post D | Sizes are estimates (about 0.5 m). The high floor is 1 m deeper in reality. The steps at the end towards the monorail are real, too: photos of 2017 show them. The lift can only be seen. Adverts are our own pictures, the sign has no names of companies |
| The passage between Pintu D and Lot 10 | Two photos of 2017, two of the owner, [the numbers](../handover/bukitbintang.md#the-passage-to-lot-10-measured-on-26-december-2026) | Built on 26 December 2026 (`passage.js`), after plan 6 that the owner approved: 7.3 m from wall to wall, pink granite in slabs of 0.6 m, dark stone along the house, before the high floor and between its steps and the ramp, steel studs at the foot of the steps | 5.8 m are free before the high floor, in reality 4.8 m, because that floor is 1 m deeper there. The yellow line is ours, it shows the way in: the real floor has none. The shop door that stood across from the opening in 2017 (ZARA) is gone in reality. Since 28 December 2026 the floor goes on there into the bay before the door of Lot 10, see "North front" in [Lot 10](#lot-10-and-the-ground-before-it). Behind the end of Lot 10 the ground is bare |

## For the guide and the lesson

The real way, from chapter 6.1 of the handover. The game has the same shape except where it says so.

- The monorail station has two street stairs, A in the west and C in the east. Both go **down to the north**. In the game the feet are at z 1277.3 (C, real 1278 to 1280) and z 1288.9 (A, real 1283, 6 m too far south). A robot walks from both doors to both platforms and back (`tests/monorail.test.js`).
- From the east hall: south door, walkway A, platform B. Real: 10 steps down. Game: level.
- From B to the **east**: 13 steps up, a landing, two narrow flights further up, into Lot 10. From B to the **west**: 4 steps down, the bridge over the street, the west junction.
- At the junction: **straight on** to the upper door of Sungei Wang (no steps), or **north up a ramp** (no steps) to the west hall, with the lift beside it.
- **Without steps:** lift, west hall, ramp, junction, Sungei Wang; and east hall, level bridge, Lot 10. There is no way down to the street from the bridge on the Lot 10 side.
- At Sungei Wang the stairs at the street lead **into the mall**, not up to the bridge. The game has that now.

The test "the guide finds a way from the crossing to every entrance" passes. A robot walked the lines from door to door (see below). The words of the lesson were not read again.

## Weak devices

The whole street counts: `far` 27,763 triangles on strong devices (limit 40,000) and 9,727 on weak ones (limit 10,000), `near` 25,422 and 8,219
(limits 30,000 and 10,000). **The street is at its limit for weak devices.** Anything new needs a trim elsewhere. Trims so far: fewer ledges at
Redland and the hotels beside WOLO, 8 bands on the red tower, plain roofs on the bridges, a plain dark ramp in place of the steps at Sungei Wang,
fewer corners at Starhill, less detail at Pavilion and Fahrenheit 88. "lowest" was looked at in the game for the crossing, the station and the
bridges, Sungei Wang with its stairs, Fahrenheit 88, Starhill and Pavilion: all read well, with fewer details.

The shell of the monorail station (what is seen from the street) has 3,704 corners on weak devices and 7,924 on strong ones. The shell of the shared code
has 6,080 on both. The old round roofs over the stairs and the lone column are gone from `monorail()` in the street's `far`, so that part of the street
is a little lighter than before. `npm run check:devices` was not run.

### How heavy the monorail station is, in triangles (25 December 2026)

The leader asked for it after the Surface measured this street ([devices.md](../devices.md#everything-joined): the picture on the platform has 80,000
triangles more than on `main`, 308,000 to 389,000). Counted with the helpers of the tests (`tests/built.js`, the same way as `tests/stations.test.js`),
and in the game with `renderer.info`.

| What | Strong devices ("medium", "high") | Weak devices ("low", "lowest") |
| --- | --- | --- |
| The usual shell of the shared code | 3,040 | 3,040 |
| The shell of this station (strong: roof 2,448, deck 304, ways 900, the rest 324) | 3,976 | 1,856 |
| `far` of the street: the old round roofs over the stairs and the lone column are gone | −210 | −108 |
| **What the new station adds to one picture** | **+726** | **−1,292** |
| The room of the platform, the same with both shells | 6,112 | 6,112 |

- On the platform of the monorail the whole picture has 387,619 triangles on "medium" (the main pass, `renderer.info.render.triangles`, one
  direction, with the new station). The station is 0.2 % of it. The extra 80,000 do not come from the station. They come from the file of the street, which is older
  (`bukit-bintang-looks`).
- **Where the weight of the street is** (strong / weak): `far` 27,687 / 9,691 and `near` 25,379 / 8,176 (with the passage at Pintu D 27,763 / 9,727 and 25,422 / 8,219).
  It got lighter after that: 22,583 / 8,333 and 21,790 / 6,015 on 28 December 2026, and 23,090 / 8,556 and 22,428 / 6,195 with the bay before the door of Lot 10.
  With what stands around the crossing since 30 December, and without the railing at Pintu E: 23,090 / 8,546 and 25,050 / 6,712. The crossing itself belongs to the streets of the city: 2,477 / 2,057 more there.

  | Part | Strong | Weak |
  | --- | --- | --- |
  | `far`: the fronts of the malls | 18,479 | 6,487 |
  | `far`: the footbridges | 8,240 | 2,720 |
  | `far`: the ends, bands and boxes of the monorail platform | 884 | 400 |
  | `near`: Jalan Alor (stalls, tables, lanterns) | 6,170 | 1,368 |
  | `near`: parked motorbikes, two rows of 11 and 9 | 3,840 | 504 |
  | `near`: the rails of the footbridges | 2,782 | 790 |
  | `near`: hedges | 2,080 | 800 |
  | `near`: railings | 1,212 | 636 |
  | `near`: Pavilion, Sungei Wang, the crystal fountain | 1,120, 1,115, 1,112 | 184, 220, 278 |
  | `near`: Lot 10, Fahrenheit 88, Starhill | 772, 540, 360 | 308, 144, 108 |
  | `near`: the 64 shop signs | 640 | 640 |
  | `near`: the rest (stalls, bus stops, posts, paving, lamps) | about 2,900 | |

- **Nothing in the station costs much and shows little.** Most of the roof is the white bows and the slanted posts under it, and those are what one
  sees from the platform. Nothing was taken out.
- **Why the whole street counts, also what is behind you:** `far` and `near` of a file are one mesh each (`meshOf()` in `src/world/built.js`), so a
  part like Jalan Alor (250 m from the platform) is drawn in every picture inside the site. If the shared code cut `far` and `near` into cells of
  about 60 m, only the cells in view would be drawn. That would save more than any trim here. It belongs to session C (`src/stations/index.js`).
- If the street has to get lighter anyway, these show the least for what they cost (strong devices, nothing of it done): the second row of motorbikes at
  the foot of the monorail (the weak devices go without it): 1,728; wheels of 8 sides in place of 12 on all 20 bikes: 640; the hedges: 2,080.

## What was checked, and what was not

Checked on 25 December 2026, in the built-in browser of the Mac (Chrome engine), on one Mac that other sessions also used:

- `npm test` (175 tests, with the Blender tool of `origin/blender` joined in) and `npm run build` pass.
- Looked at in the game on "high": the crossing by day, at dusk (19.2) and at night (21.5); Sungei Wang by day, dusk and night; Pintu D from the pavement; the stairs of Sungei Wang and the painting; the red board at night; the walkways from below; the new corner of Lot 10 (glass front, canopy band, white column) from the crossing, from close and from the west side, by day and at night (21.0). On "lowest": the crossing, the entrance, the station strip, Fahrenheit 88, Starhill, Pavilion, Sungei Wang, the stairs and the corner of Lot 10.
- A robot walked with the real walking code (`player.walk` with the solids of the game): east door of the hall, walkway A, platform B, up to Lot 10 (heights 6.4, 8.5, 11.1); platform B, over the street, to the door of Sungei Wang (5.8); the ramp from the junction to the west hall (6.0 to 6.35); the level bridge into Lot 10 (6.4); the new stairs from the street up 2.0 m to the lower door. All came within 0.4 m of the planned heights (the robot stops about 0.4 m before each point).

Checked on 26 December 2026, in hidden Chrome in the cloud, where the processor draws:

- The passage between Pintu D and Lot 10: through the cameras of four real photos, from all sides and from above, by day (9, 11, 14 and 16 o'clock) and at night, on "medium" and "lowest".
- A robot followed the guide through it into Pintu D, from Pavilion, from the square before the monorail and from beside the house. `tests/lot10.test.js` checks its width, its floor and the
  ways through it.

Checked on 28 December 2026, in hidden Chrome on a laptop with Windows:

- The north front of Lot 10 with its bay: the 14 views of `scripts/views/bukitbintang-lot10.json` (from the passage, from inside the door, from the street, from the crossing and from the place of
  the photo of 2021), at 11 and at 21 o'clock, on "medium" and on "lowest". Compared by eye with pictures of the two videos.
- The real walking code went in at the door and out again, along the wall and round the bay, with the camera behind the avatar.
- `tests/lot10.test.js` checks that the way from both ends of the high floor of Pintu D is level all the way in, that the shops, the columns and the walls behind the door hold people, that nobody
  gets stuck, that the ceiling covers the whole opening, and that nobody looks through a gap into the empty house.
- All tests and the build pass. How smooth it runs was not measured (`npm run check:devices`).

Checked on 30 December 2026, in hidden Chrome on a laptop with Windows:

- The crossing by day from straight above, from where photo X1 was taken and from 17 more places, most of them at the height of the eyes. From 6 places also at 23 o'clock on "medium" and by day on
  "lowest". Compared by eye with X1 to X3.
- `tests/crossings.test.js`: nothing of the map comes through, no bar is hidden or lies under a kerb, every row of bars leads from one low kerb to the next, and the ways for the guide lead over them.
- `tests/stations.test.js`: what stands there is on the pavement and in nobody's way.
- The avatar walked over all eight rows of bars, both ways, from pavement to pavement: nowhere stuck, and at most 4.5 cm up or down from one picture to the next.

Not checked:

- `npm run check:devices` was **not** run: other sessions work on the same Mac. It has to be run before a pull request.
- No phone, no Safari, no Firefox. On Windows only the north front of Lot 10 and the crossing.
- At night only the crossing, the red board, Sungei Wang, the corner and the north front of Lot 10 were looked at. Fahrenheit 88, Starhill, Pavilion, the rest of Lot 10 and the bridges were looked at by day only.
- Nothing was compared with new pictures. Everything is from the handover, so its [R] and [G] marks hold for this document.
- The words of the lesson and of the guide were not read in the game after the change.
- The names on boards were not checked against the real boards again.

### The monorail station (25 December 2026, branch `bukit-bintang-monorail`)

Checked in the built-in browser of the Mac, on one Mac that other sessions also used:

- `npm test` (370 tests) and `npm run build` pass. `tests/monorail.test.js` is new, 6 tests: the two street stairs have their names and sides; a robot walks
  with the real walking code from both doors to both platforms and back (8 walks, also in the street before the stairs); nobody walks through the white
  columns; the camera stays below the roof along both platforms; the shell stays within its budget of corners (strong < 9,000, weak < 4,600). The robot did
  not stop on the lowest steps of A.
- Looked at on "high" by day: the station from the north, the east, the west and from above; from the street under the deck; the roof from the platform;
  the stairs C and A from the street, and C from the stairs. By night (hour 22): A and the platform. On "lowest": the station from the north, A, and the platform.
- Looked at again in Street View (SV2): both carriageways, the median, the columns, the underside of the deck, the east hall.

Not checked:

- `npm run check:devices`; a phone, Safari, Firefox, Windows.
- The guide was walked by the robot of the test, not by hand in the game. The arrow of the guide on the steps of A was not watched.
- By night the roof was seen from the street and the platform only for a moment; the underside of the deck at night, and both stairs from inside by night, not.
- Nothing was compared with new pictures after it was built, except the road (SV2).

## Shapes from Blender

**None so far.** Since 25 December 2026 the shared Blender tool may be used (`models/README.md`): all models of one place together at most 150 KB, only for clumsy
shapes (curved, folded, rounded), only shapes we make ourselves. Everything here is built in code, also the folded metal of Lot 10: upright folds are flat faces. These
three could be made with the tool later, if somebody finds the code shape clumsy when looking again:

| What | Size | Where the measure comes from |
| --- | --- | --- |
| The round glass tower of Lot 10 | 33.6 m high; round part with the middle at (41.8, 1353.1) and radius 6.1 m; panes 1.2 to 1.35 m, 13 rows of glass. Now a line of 7 points, rounded once | Chapter 5.2 of the handover [M, 0.4 m] |
| The crystal of Starhill | About 11 to 27 m high; tall narrow triangles of dark glass and pale pleated panels, a broken top edge with points | Chapter 10 of the handover [R] |
| The three bowls of the fountain of Pavilion | 3.6 m high, the lowest bowl 6 m wide, a round pool of about 10 m with a black edge | The owner's page and videos, chapter 11 of the handover [R] |

## Needed from the shared code

Not in the files of the station. Session C owns them. What is done is marked.

1. **Raise the hall floor of MR6 by about 2 m.** `shared/station.js` puts the hall floor of every raised station 5.4 m below the rails, here y 56.35. Real is 57.5 (west hall) to 58.4 (east hall). Then: walkway A gets its 10 steps (`BRIDGES` `hall`, `door` and `level` in `bridges.js`), the cream bands at the deck ends (`deck.js`) move up by 2 m, the underside of the deck (`shell.js`) rises by 2 m, and the doors of the hall can follow the real gates. **Still open.**
2. **Doors of the hall and the feet of the street stairs.** *Partly done:* the exits of MR6 are in the entry now (`exits`), both stairs go down to the north and the feet are at z 1277.3 (C) and z 1288.9 (A). Still open: the real gate A is at z 1301 (u = 6.9) and the game puts it at u = 16, because the stairs to the platforms hang on the side walls up to there; so the foot of A is 6 m too far south.
3. **A switch "this station draws its own roof, deck and columns".** *Done* (`shell` in the file of the station).
4. **The road under the track.** *Done* (`oneway` and `roads` in the entry; the 31 MB of map files were not built again).
5. **The columns along the line.** *Done near the station* (`columns` in the entry, seven of the track and five of the station). The columns far from the station still come from `beamColumns()` and `stationColumns()` in `scripts/lib/site.mjs`, baked into `public/data/transit.bin`.
6. **The whole line:** `monorail()` in `src/transit/track.js:309` should draw the recess, the rails and brackets on the beams and the net walkway along all of the line, not only over the crossing. Beams and platforms are 1.1 to 1.3 m too high. The real station has two halls and a wider hall; the game has one. **Still open.**
7. **Traffic lights:** *Done* without it: the lamps change in the shader by the clock of the city.
8. **The ground at Jalan Walter Grenier** is about 2 m too high. The food houses, the canopies and the foot of the big grey roof stand 2 m too high against Lot 10. **Still open** (looked at on 27 December 2026): the ground has one height every 62.5 m, in the data and in the drawn ground, and the real street falls about 1.5 m in the last 20 m. It takes either new map files with finer heights there, or a list of local dips that `Terrain.at` in `shared/terrain.js` applies and finer ground cells around them in `groundMesh` (`src/world/paint.js`). Both change code or data of the whole city.
9. `tests/moved.test.js` (session C's file) got one small change: the test "columns of a station move…" takes the `columns` of the Bukit Bintang entry out while it runs and puts them back, because the entry has its own now. `tests/built.js` takes a fourth argument, `options`, like `{ plain: true }`.

## Sizes that are not known

Not built, because the pages give the thing but not its size. A photo or a number from the owner is needed.

- The round green top on the glass tower of Lot 10: how wide and how high.
- The flat canopy over the square of Lot 10: its corners.
- The three painted columns east of the monorail station: how thick and how high, and what they carry.
- The small trusses of the station roof: their height and how far apart their bars are.
- The round grey platform at the foot of stairs C: how wide.

## At night (27 December 2026)

Fahrenheit 88, Starhill, Pavilion and Lot 10 were looked at in pictures at 21:00, and pictures were taken at 23:00. Put right: the crystal of Starhill is washed
pink, violet and blue from below. Still different: the rings at the foot of Pavilion's right block do not shine gold.
Views to look again: `scripts/views/bukitbintang-rest.json`.

## To do

For the owner: nothing is open about Lot 10's corner. They chose the white folded metal on 25 December 2026, and it is built. If they want the real corner of
today after it is finished, `corner()` in `lot10.js` is the part to change.

For the builder, in this order: the items marked "Not built" in the tables above (for the monorail: what still needs a size, see "Sizes that are not known"); the real 10 steps in walkway A after number 1, and the underside of the deck 2 m higher; `npm run check:devices` before and after anything that changes the weak numbers;
one test on a phone at the very end.
