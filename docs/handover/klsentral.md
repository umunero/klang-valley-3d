# Hand-over: KL Sentral and Muzium Negara (stopped on 25 December 2026)

## Done (commit 76758a0, this file in the next commit)
- `src/stations/klsentral.js` (KJ15, KT1, MR1) and `src/stations/muziumnegara.js` (KG15), two entries in `SITES` in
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

## Open, in order
1. Recolour the museum (earth-tone murals, dark grey-brown roof, red-brown wide stair, white canopies and pylons); move the locomotive.
2. Muzium Negara hall (`hall` in the file): single island, so `hall.y` must be 6.9 (the default of `shared/station.js`), one
   well per level, exits A and B only (they must match `shared/stations.js`). Style from the video and pano: white walls,
   tan slat ceiling, ticket machines along one wall, gate row, a way to the walkway as a board only.
3. KL Sentral LRT ticket hall (raised station: `doors` in the file, not `hall`), star-pattern floor, granite walls.
4. Walkway interior (glass and blinds, slat ceiling) over the map's raised pieces; the NU Sentral way to the monorail
   (watch the 6:58 video first).
5. Colours of NU Sentral podium, hall and towers from the panos above; boards "KL Sentral-redONE" decision.
6. Look at night and on "lowest"; then update `docs/places/klsentral.md` (this file's facts need links there).

## Needed from job 7a's files
- A way from KJ15 to KG15 by the walkway: Muzium Negara has no street exit "C" in the data; the walkway starts inside the gates.
- A walk through NU Sentral between KL Sentral and MR1 (410 m, overhead bridge into the mall); `links` cannot do a mall.
- A decision about KT1 exit "C" (see above).

## Checked / not checked
Checked: tests, build, day view of museum, entrance B, signpost. Not checked: night, "lowest", entrance A, NU Sentral boards
from outside, any hall (none built), `check:devices`.
