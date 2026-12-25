# Hand-over: KL Sentral and Muzium Negara (25 December 2026; round three by B3 at the end)

## Done (commit 76758a0, this file in the next commit)
- `src/stations/klsentral.js` (KJ15, KT1; MR1 took the look of its line in issue 40) and `src/stations/muziumnegara.js` (KG15), two entries in `SITES` in
  `shared/stations.js`, `tests/klsentral.test.js`, `docs/places/klsentral.md`.
- Muzium Negara: glass entrances A and B (B with a glass lift), posts, signposts, the museum front (murals, porch, horned roof),
  a locomotive, name boards and plain bases on Q Sentral and Menara CIMB. The map's two small entrance buildings are hidden.
- KL Sentral: name boards (hall, NU Sentral, Parkson, Menara Allianz Sentral, NU Tower 2), plain bases, signpost, post, bus stop,
  two rows of motorbikes and a paved floor under the monorail.
- `npm test` (174) and `npm run build` passed at 76758a0. Looked at by day only, high level, in the in-app browser. Night and
  "lowest" were not looked at (only the triangle-limit test covers "lowest"). `check:devices` was not run.

## Still a guess (round one, from text pages only)
Colours of the glass, murals, roof and plain bases; where the locomotive stands; the real name of the LRT station is
"KL Sentral-redONE" (since 29 May 2023) but boards say "KL Sentral".

## Seen in round two (Claude in Chrome worked: Street View and YouTube, no sign-in, nothing downloaded)

### Street View (Google Maps, no code can use it; looked at 25 December 2026)
- **National Museum front** (pano Jan 2021 / Jan 2020, "Johnson VR 360", "Jenzy Ben"): a very wide stair of dark red-brown steps
  over the whole middle bay; at the top a tall recess with patterned (jali) panels and **three white pointed canopies**, between
  two heavy white pylons. Both sides: white concrete boxes with **curved dark-grey cantilever canopies**. The two murals are
  **earth tones** (terracotta, orange, ochre, brown, a little blue), not bright primary colours as in our game. The roof is
  pitched with **dark grey-brown tiles**. The forecourt is pink-brown brick with huge dark letters "SELAMAT DATANG / WELCOME".
  Our murals, red-and-blue mosaic and roof colour should change to this.
- **Locomotive** (pano Oct 2018, "360in360"): a green steam locomotive with a yellow stripe and number 321.01 stands at the
  **east side** of the museum, close to a white arched gate; more locomotives stand in a row behind it. Pano position about
  3.1379, 101.6882 (game x -2596, z 2227), looking west; the locomotive axis runs east-west, south of that point. Our guess at
  (-2733, 2262) is on the west side and is wrong. Move `LOCO` in `muziumnegara.js` to about (-2606, 2231) and check with the test.
- **Muzium Negara concourse** (pano Oct 2024, Google): white tiled walls, white floor, a ceiling of **tan/brown slats**
  (aluminium baffles), long light strips, escalators in a row, a wall sign "Muzium Negara / Jalan Damansara".
- **KL Sentral main concourse** (pano Oct 2014, level 2): pink-brown granite walls, a floor with big star shapes in brown, black,
  white and orange, curved balconies with glass rails, a layered beige ceiling, a glass front with aluminium frames.
- **NU Sentral** (pano Jul 2022, inside): a big bright atrium with six or more levels, white-cream, glass rails, escalators.
  **Outside on Jalan Tun Sambanthan** (pano Mar 2024, 116 and 201 Jalan Tun Sambanthan): a podium with a very large canopy with a
  silver metal underside, grey stone-clad square columns, a drop-off with **red brick paving**, a blue police booth, taxis.
- **Jalan Stesen Sentral** (Mar 2024): white concrete road fences, towers with timber-look and white louvre fronts, rocks and
  planting beside the road. A tower podium (Oct 2024, near entrance A) is white with horizontal louvres and planters on top.
- **KT1 exit "C"** on Jalan Tun Sambanthan: Street View there (pano Mar 2024) shows the NU Sentral podium and a taxi drop-off,
  no ERL sign was seen. It is **not confirmed wrong**; nothing was changed in `shared/stations.js`.

### Video: [MRT Muzium Negara to KL Sentral | Walking Guide](https://www.youtube.com/watch?v=khyec1g-WdY) (Jalan Jalan MRT, 4:09, watched at 0:05, 0:35, 1:15, 2:00, 2:50, 3:45)
1. 0:05 Up a long escalator from the platform. White wall with a green stripe, green overhead signs, a screen.
2. 0:35 A long wide concourse: grey floor, light strips, **a row of grey ticket machines with blue screens on the right wall**,
   a colourful mural on the left wall.
3. 1:15 **Very long escalators, two pairs side by side** (about three flights), steel sides.
4. 2:00 The covered walkway: **glass sides with white blinds, diagonal steel braces, a tan slatted ceiling, grey floor**, wide.
5. 2:50 The walkway ends at KL Sentral with **a short stair down** beside big Tourism Malaysia posters, glass doors, taxis outside.
6. 3:45 In the KL Sentral concourse: **fare gates with a yellow tactile line, and a big orange/teal/pink street-art mural**.
Other videos found, not watched (search "KL Sentral to Muzium Negara MRT walk walkway"): Jalan Jalan MRT "Muzium Negara MRT to
KL Sentral LRT Interchange" (5:33) and "KL Sentral Monorail to Muzium Negara MRT Interchange" (6:58); KLwalkerJALANjalan
"[Walk] from KL Sentral Monorail Sta. to Muzium Negara MRT Sta." (8 years old).

### Map facts for the walkway
The map already has the raised walkway as canopy pieces (style 7, raised), from near Menara CIMB (-2770, 2385) south along
x about -2740 to z 2475, then south-west to the hall of KL Sentral at about (-2790, 2515). It is not a road with a lift, so
`links` cannot reuse it. Not compared with the video.

## Open, in order (state at the end of round three)
1. ~~Recolour the museum, move the locomotive.~~ Done (round three).
2. ~~Muzium Negara hall.~~ Done (round three), see below.
3. KL Sentral LRT ticket hall: **only the shared code can do it**, see "Needed from the shared code" below.
4. ~~Walk 1 and the walkway interior.~~ Built by session C: [walks.md](walks.md). Walk 2 (monorail): **watched, written down below, not built**.
5. ~~Colours of NU Sentral podium, hall and the old arched building.~~ Done for the podium, the hall base and the arched building;
   the towers (Menara Allianz Sentral, NU Tower 2) are still the map's plain blocks. Board "KL Sentral-redONE": the owner decides.
6. Looking: day and night, "high" and "lowest", done for the hall of Muzium Negara and the colours; see `docs/places/klsentral.md`.

## Needed from job 7a's files
- ~~A way from KJ15 to KG15 by the walkway.~~ Built: [walks.md](walks.md).
- A walk through NU Sentral between KL Sentral and MR1 (410 m, overhead bridge into the mall); `links` cannot do a mall.
- A decision about KT1 exit "C" (see above).

## Checked / not checked
Checked: tests, build, day view of museum, entrance B, signpost. Not checked: night, "lowest", entrance A, NU Sentral boards
from outside, any hall (none built), `check:devices`.

## Round three (B3, 25 December 2026): what was done

Branch `claude/place-kl-sentral-80661d`. Commits: museum front and locomotive (3985e73), hall of Muzium Negara (de1308c, 6176aed, 36d8cfa),
colours of KL Sentral (15b72b8). Test files: `tests/klsentral-hall.test.js` (the hall), `tests/klsentral.test.js` (places).

- **National Museum front, after Street View** (road view Mar 2024, photo sphere Jul 2018, Jan 2021 and Jan 2020): dark earth-tone murals,
  dark grey-brown tile roofs, one very wide stair of dark red-brown steps, three white pointed canopies over a jali recess, two heavy
  white pylons, white boxes with dark curled canopies, a horned gable. `src/stations/muziumnegara/museum.js`. The map's building had a
  3.3 m notch in its front: `corners` and `tall` in `shared/stations.js` (new key `corners`: vertices of a building to leave out; it was called `drop`
  first, but B1 uses `drop` for footways).
  Still different: the real forecourt is higher, with the words "SELAMAT DATANG / WELCOME" on the paving, rows of flagpoles, and a
  herringbone landing; the museum inside is not built, the stair is only for looking (walls stop people).
- **Locomotive**: a green steam engine with a yellow stripe and the number 321.01 (pano Oct 2018), `LOCO` is now (-2606, 2224). The real
  place is "at the east side, near a white arched gate", where a row of engines stands; we have one. The test needs 6.8 m of free room.
- **Hall of Muzium Negara** (`src/stations/muziumnegara/hall.js`), as in the 4:09 video and the pano of Oct 2024: white walls with a green
  stripe, a ceiling of tan slats, light strips, six grey ticket machines with blue screens on the right wall (walking to the exits), a
  row of gates, exits A and B only. Two stairs down, one over each escalator of the platform (they come up inside the hall at u = -8.4
  and 8.4; with one stair the balustrades of the other pushed through the floor). `hall.js` (shared, small change): with two stairs
  of one level the player arrives at, and goes down by, the stair over the escalator that was used; and the "hall zone" of a low hall
  starts above the climb of the platform escalators (`zone()`).
  **Not built**: the colourful mural on the left wall (seen at 0:34 to 0:50 of the 5:33 video: cartoon people and market scenes, bright
  colours on white, about 2.5 m high, along 20 m or more), the customer desk, the real length of the hall. The length is ours; only the
  stairs A and B to the street are real. Behind the gates begins the way to KL Sentral: [walks.md](walks.md).
  The hanging boards have a back (25 December 2026, after the lead's note that people coming in by A or B saw empty black boxes): "Tren MRT /
  MRT trains" with an arrow, to the left from the arm of A, to the right from the arm of B, straight on in the long hall. `hall.js` (shared):
  the back picture of a board now stays inside the box of a low board (it was 0.9 m high on a box of 0.63 m).
- **NU Sentral and the main hall without made-up shop names** (25 December 2026): the game draws a "shop" of the map with more than 4200 m2
  as a shopping centre (`lookOf()` in `src/world/buildings.js`), with stone panels, posters and shop names from `shopart.js` on its upper
  floors; the NU Sentral podium and the main hall (a "civic" building of 5584 m2) got that look, e.g. "PET SHOP MANJA" on the wall above the
  louvres. New key `style` in `SITES` (`[x, z, radius, STYLE]`, by the middle of the corners): `mend()` gives those two buildings the look of
  an office. The louvres and the name boards are as before. Test: `tests/klsentral.test.js`.
- **Colours of KL Sentral** (Street View, Jalan Stesen Sentral, Mar 2024): the building beside the road with rows of arches is pink-brown
  granite (it looks like part of the station complex; its name is not known). Map: 22.6 m, ring at (-2735, 2620), (-2695, 2599), (-2677, 2633), (-2717, 2654)); its four walls are clad in
  bands of granite and dark slits (`arches()` in `klsentral.js`; the arches themselves are not modelled). The base of the main hall
  has the same granite (a guess: only the interior floor and columns of the hall were seen in the videos). The NU Sentral podium is
  dark grey louvres in front of glass (photo: louvres over glass, Mar 2024). Not changed: the towers (Menara Allianz Sentral, NU Tower 2).

## The walks, for session C (watched on 25 December 2026; walk 1 is built, the others are not)

Videos by Jalan Jalan MRT (the picture says mrt.com.my), seen with 12 moments on a sheet, no sound. Lengths are **estimates**: seconds
times 1.35 m/s on the flat (the walker is not slow), 0.5 m/s along an escalator; they can be 25% wrong. The sum for walk 1 is 420 m;
the straight line from the museum station to KJ15 is 342 m, so that fits. Levels are "up" or "down" as seen, not in metres.

### Walk 1: Muzium Negara MRT to the KL Sentral LRT ([uYE9kVskHA4](https://www.youtube.com/watch?v=uYE9kVskHA4), 5:33)

| Time | What is there | Up / down | Length |
| --- | --- | --- | --- |
| 0:00 | Top of the platform escalators. A wide hall (grey stone floor with a black tactile line, white walls with black skirting, strip lights, a glass shop front on the left) | | 38 m |
| 0:28 | **Fare gates**: about ten silver gates in a row (green arrow and red X lights). The walker turns left to pass them | | 8 m |
| 0:34 | The corridor after the gates, about 7 m wide: right wall white panels, doors and adverts; left wall a **colourful mural** | | 28 m |
| 0:54 | A lobby with big white round columns; black tactile stripes in the floor (a short stair or a ramp, not clear). Hanging sign at 1:24: "Menara CIMB, Hilton, Meridien" and "Platinum Sentral, Q Sentral" with arrows | | 10 m |
| 1:00 | Foot of **four escalators side by side** (red lights at the foot, yellow edge lines, round red side panels). Two pairs | | 10 m |
| 1:08 | Ride **up**, 30 s: long, more than one flight (the next bank is seen above at 1:30). Rise 7 to 9 m (guess) | up | 15 m slope |
| 1:39 | Top: a wide hall, ceiling of timber-look slats in waves, glass wall on the right with white blinds and diagonal steel braces, grey floor | walkway level | |
| 1:39 | The covered walkway, 7 to 8 m wide: glass and blinds on the right, white panels on the left | | 38 m |
| 2:06 | **Three travelators** side by side (red lights at the start, round red "CAUTION" stickers on the sides) | | 20 m |
| 2:20 | After the travelators, on the left a **wide stair down** (steel rail) to a lobby with glass doors and a taxi lane; the walker goes straight on, along a big red advert | | |
| 2:30 | The walkway goes into the KL Sentral building under a red band sign "... KUALA LUMPUR" | | 15 m |
| 2:42 | The big hall with the arched steel roof (sun on a granite floor). Starbucks with a timber canopy (2:51), a banner for KLIA Ekspres tickets, a corridor with McDonald's (3:00) | | 48 m |
| 3:18 | The main concourse: floor of pink-beige granite with big **eight-pointed stars** in black and brown, orange diamonds, black stripes; round red columns; steel arches. KLIA Transit counters (4:12 to 4:21, pink sign), ATMs (4:30), a recycling machine in yellow and green | | 110 m |
| 4:39 | LRT: a pink-red hanging sign; a map board; a white and red customer service counter; a **red wall with a big Malaysian flag**; then the **silver fare gates** (4:52) | | 20 m |
| 4:58 | Behind the gates: a lobby with grey stone walls, dark red timber-look panels, two pink and blue advert screens, a white ticket kiosk, round columns in grey, yellow tactile patterns in the floor | | 20 m |
| 5:08 | **An escalator and a fixed stair, both down**, to the platform | down | 5 m |
| 5:16 | Platform: yellow tactile line, tan tiles, high steel roof with orange arches, white and blue train behind half-height screens with white advert panels | | 20 m |

Facts that matter for the game: (1) the way to KL Sentral starts **after the gates, in the unpaid hall of the museum station**; (2) the
raised walkway is about 100 to 130 m long and has **three travelators**, as the map's raised footways (from near Menara CIMB (-2770, 2385)
south along x = -2740 to z 2475, then south-west to the hall at about (-2790, 2515)) were said to run; (3) at KL Sentral the **LRT platform is
below the concourse**: from the gates one goes **down** to the platform. The game builds the hall of KJ15 **below** the platforms, with
stairs up (`shared/station.js`, `hall.y = -5.4`). That is the wrong way round for this station.

### Walk 2: KL Monorail to Muzium Negara MRT ([dewsy5cUc-w](https://www.youtube.com/watch?v=dewsy5cUc-w), 6:58)

| Time | What is there | Up / down | Length |
| --- | --- | --- | --- |
| 0:00 | The monorail platform: grey-blue screen doors, a check floor of tan and dark squares, a yellow tactile line, a steel roof | | |
| 0:12 | Along the platform to its end (a yellow and black striped pole), then a **covered bridge**, grey floor, tactile line, glass on the right, white boxes between the columns. **No stair**: the bridge is at the level of the platform | level | 40 m |
| 0:36 | The bridge ends **inside NU Sentral** (one level): a hall with shops | | 10 m |
| 0:48 | The mall corridor, straight on, a tactile line in the floor, shops both sides (Bath & Body Works at 1:00, fashion, phone cases at 1:24), an atrium with escalators at 1:36, a food row at 2:00 and 2:12. Orange directory signs with arrows (1:12) | level | 120 m |
| 2:24 | The mall exit with a "Thank you for shopping at NU Sentral" gate; just behind it an **escalator down** into the KL Sentral main concourse | down | 5 m |
| 2:36 | The main concourse (stars, red columns, recycling machines at 3:00, curved LED screens at 3:24) | | 90 m |
| 3:36 | A corridor with white round columns and shops (3:36 to 4:12), then a lobby with plants and glass doors to the taxi lane | | 50 m |
| 4:24 | A **wide stair up** (about 12 steps, steel rail on the right), escalators beyond | up | 10 m |
| 4:40 | The covered walkway (curved slat ceiling, glass, a blue information screen at 5:15, a yellow and black pole), the travelators, then at 5:50 the **escalator down** (the long pairs) | down | 150 m |
| 6:25 | The unpaid corridor of the museum station (white walls, wet floor signs), to its gates | | 30 m |

### Walk 3, short: KL Sentral LRT to the monorail ([LaepSFYJSj8](https://www.youtube.com/watch?v=LaepSFYJSj8), 3:50)

LRT platform (0:00), escalator **up** (0:19), the grey lobby (0:38), the gates (0:57), the main concourse (1:16, the pink KLIA Transit sign on
the left), then **up** an escalator at the far side into NU Sentral (1:35), the mall corridor to a glass door beside an Illy cafe (2:51),
a long glass-sided bridge (3:10) to the monorail platform (3:29). About 280 m.

## Needed from the shared code (for session C and the lead)

1. **Raised halls look the same everywhere** (`hallInside` in `src/transit/stations.js`): the file can only add `doors`. KL Sentral needs:
   a floor with the star pattern (pink-beige granite, black and brown eight-pointed stars, orange diamonds), granite walls, a layered
   beige ceiling. A `look` for raised halls in the station file (floor, wall, ceiling, and a board painter for the floor) would do it.
   I did not put doors into the file, because none leads anywhere: a door opens into the air where the real way is a bridge or a hall.
2. **The levels of KJ15 are the wrong way round** (see walk 1): in the video the hall with the gates is **above** the platforms and the way
   goes **down**. `stationLayout` puts the hall of a raised station below the platforms. Also the platform in the video has a steel roof
   with orange arches, half-height screens and a platform escalator pair with a stair.
3. ~~A walk of 420 m between the two stations~~ (built) **and a walk through NU Sentral** (walk 2): `links` cannot do a hall, a travelator
   or a stair that is up for one direction and down for the other. The museum station has no exit "C" in the data, but the real way
   starts **inside the gates** (the hall plan in `src/stations/muziumnegara/hall.js` has the board `toSentral` only). To build the
   way, `exits` in the hall plan needs an entry that is not a street exit (a name that is not in `exitsOf`), and the test in
   `tests/klsentral-hall.test.js` (`exitsOf` against the plan) has to follow.
4. **Muzium Negara and one platform with two escalators**: done in `hall.js` (two wells of one level). If `underRooms` changes the
   places of the escalators (`x0 = k * 17.5`, `x1 = k * 8.4`), the wells in `hall.js` of the station (`at: [-8.4, 0]` and `[8.4, 0]`) must follow;
   `tests/klsentral-hall.test.js` compares them with the real `lifts`.
5. Not mine, only seen: KT1 exit "C" on Jalan Tun Sambanthan (-2653, 2779) is not confirmed wrong; Street View shows the NU Sentral podium
   with a taxi drop-off and no ERL sign.
6. **A post of the usual roof hides the poster in the middle of the back wall of KJ15** (found by the check over all stations, 25 December 2026): on both
   platforms (u 0, v -8.65 and 8.51) a post of the usual wing roof stands 24 cm wide over the poster, which is 88 cm wide. Both rows are made by the shared code
   with `range()`: posts `range(from + 2, to - 2, 9)` in `roofs()` / `wingRoof`, posters `range(from + 5, to - 5, 9)` in the back wall of `platformInside`. For a
   platform of `long` 39 (72 m trains) both rows have a member at u 0. A station file cannot move the usual posts, so nothing was changed here. Abdullah Hukum
   has its own roof and is mended in its file (PR 11). For the shared code one line does it, in the loop of the posters: skip the poster (or hang it
   at the next free place) when `postsOf(s).some((q) => Math.abs(q - u) < 0.8)`; or let the posters of the back wall use `standsOn()`, which already keeps clear of the posts.

## Questions for the owner

- "KL Sentral" or "KL Sentral-redONE" on the boards (the LRT station has had the second name since 29 May 2023)?
- The museum interior (the stair is only for looking now): build it later, or not?
- The locomotive: one engine at the east side. The real place has a row of them; more are cheap but their places are guesses.

## Checked / not checked (round three)

Checked: `npm test` and the walk of the player and the guide in the hall (in by A and B, down to the platform by both escalators, up and
out by A and B). Looked at in the 3D game, in the in-app browser, on "high" and on "lowest": the museum front by day and night (high; lowest
by day), entrances A and B by day and night (both levels), the pink-brown building by day and night (both levels), the NU Sentral name
board by day and night (lowest) and by day (high), the locomotive by day and night (high; not drawn on lowest, as planned), the hall of
Muzium Negara by day and night (lowest; day at high). Looks right: the colours, the boards, the hall. Seen and left as it is: the board NU
SENTRAL (on the wall at (-2676, 2683)) is half hidden from some places by a map building in front of it.
Not checked: the hall at night on "high" (it looks the same indoors, so low risk); the middle levels "low" and "medium";
`check:devices` (not allowed on the shared Mac); a phone; the real LRT station at KL Sentral inside (not built).

## Blender (allowed by the owner on 25 December 2026)

**Shapes from Blender in this branch: none.** Everything is code. The tool (`npm run models`) was not used here. The rule in `docs/NEXT.md` is
"what is good stays": the curved parts that exist (the boiler and wheels of the locomotive, the canopies, the horns of the museum) are made
with tubes, folded plates and crossed beams, and were put next to Street View. They look right from the street, so nothing was built again.

Shapes that could profit later, if the owner wants them. Not planned:

| Shape | Now in code | Size | Where the measure comes from |
| --- | --- | --- | --- |
| Locomotive: boiler, wheels with spokes, rods, a rounded cab roof | a 16-sided boiler, 14-sided wheel discs, flat cab walls | about 12 m long, 2.6 m wide, 3.6 m high (to the top of the chimney) | colours and the number 321.01 are from the photo sphere of Oct 2018; **the size and the type of the engine are a guess** |
| Arched recesses on the pink-brown building beside Jalan Stesen Sentral | bands of granite and dark slits | the building is 22.6 m high on the map; the size and the number of the arches are **not measured** | road view of Mar 2024 |
