# What is done and what is not (25 December 2026)

## Summary

The session that made the game so far was stopped and archived by the owner on 25 December 2026. This is how it leaves the game:

- **Teach Rapid KL by From and To: done.** The lesson shows a trip step by step, then the same trip can be walked and ridden in
  the 3D city. A robot went from KLCC to Bukit Bintang without getting stuck. What is missing: the way on foot from one line to
  another inside a station, see job 7a in [NEXT.md](NEXT.md).
- **Run smoothly on every device: not proven.** A real Android phone, a real iPhone and a Mac were smooth, all with older
  versions. No real tablet and no weak phone was tried. The imitated weak phone has 28 to 52 pictures a second.
- **Started, not finished:** less work for weak phones, on the branch `job-4`. It is not in `main`, and a measurement at full
  speed speaks against it, see [job 4a](NEXT.md#4a-less-work-for-weak-phones). The desktop PC goes on with it.
- **Started, not finished:** the walk from one line to the other at Masjid Jamek, on the branch
  `claude/intelligent-rosalind-d60f31`. It is not in `main`. It works with the guide, but one of 201 tests fails and some checks
  are missing, see [job 7a](NEXT.md#7a-change-trains-on-foot). The owner stopped that session on the same day.
- **`main`** is the last version that was measured on all imitated devices. The private page on claude.ai shows the same game.
- **Waits for the owner:** a check on a real weak phone (job 1), and whether and where the game goes online (job 5).
- **Who goes on with what:** see "Who does what" in [NEXT.md](NEXT.md#who-does-what).

## Done

- **Lesson**: From and To, up to three ways to go, real fares for tokens and cards, ten or so steps to try
  (machine, gates, signs, ride, change, way out). Then the same trip in the 3D city with a guide and tips.
- **Guide**: leads along streets, footpaths and footbridges, not through houses, to the entrance with the shortest way.
  Arrows on the ground and a line on the small map show it.
- **Changing on foot at Masjid Jamek**: one walks between the Kelana Jaya Line and both raised platforms without a dark
  screen, with signs, floor arrows, the guide and the lesson. It works, but it is **not finished**: what is left is in
  [NEXT.md](NEXT.md#7a-change-trains-on-foot).
- **City**: 798,473 buildings and 42,000 km of roads and paths from OpenStreetMap, day and night, sound. Flyovers have
  ramps, footbridges have stairs. One steps up onto the pavements, and houses, trees, grass and sports fields go on over the
  edges between the map tiles.
- **No other people and no cars**, so that every device has less to do. The owner decided that on 24 December 2026. Their
  code is still there and tested, but it is not loaded: people in the streets, stations and trains, traffic with traffic
  lights and its sounds, cars to drive. The numbers of `people` and `cars` in `src/core/settings.js` bring them back.
- **Trains**: 8 lines with 175 stations: LRT, MRT, KL Monorail and KLIA Transit, no KTM. Underground, raised and
  ground-level stations follow the real ones. Timetable, travel times and route planner. One can sit down on the seats.
  At the end of a line the train says so and goes back; the rails end there at a buffer stop.
- **Landmarks**: Petronas Towers, Suria KLCC with the lake and its fountains, KL Convention Centre, KL Tower, Merdeka 118,
  Exchange 106, Batu Caves, Merdeka Square, National Mosque, Masjid Jamek, Thean Hou Temple, Bukit Jalil stadium, Sunway
  Pyramid, Blue Mosque, Putra Mosque. Those at KLCC were modelled after photos.
- **Stations with a look of their own**: Bukit Bintang (MRT and monorail), after photos: five glass entrances at their real
  places with escalator and stairs, the red wall below ground, a ticket hall to walk through, with signs, and letters and
  arrows on the floor, to Pintu A, C, D, E and F, the monorail with its green signs, roofed bridges from its ticket hall to
  Lot 10 and Sungei Wang, names on malls and hotels, the names of 64 shops and food places from OpenStreetMap, bus stops,
  signposts, yellow paving, parked motorbikes, food stalls.
- **Devices**: four quality levels, chosen by measuring the device. Sharpness, details and pictures a second adjust
  themselves. When that is not enough for 30 seconds, the city gets simpler, also for the next visits. Old browsers and
  devices that are much too slow get the lesson and the map; they can still ask for the city.
- **Start**: the lesson works at once. Meanwhile the city is built in the background, so the page does not stand still:
  5 to 7 seconds on a laptop at the first visit, 3 at the next ones, 9 to 13 on an imitated phone with a mobile network.
  The fronts of the houses get their last details some seconds later. Pictures that come late until then do not count
  when the game adjusts itself.
- **New places**: after a jump it stays dark until the streets are there and the graphics chip has caught up, so the first
  picture does not stand still. The rest is built while you walk. Helpers paint the ground with the processor, not with the
  graphics chip, because that would stop the pictures.
- **Check this device**: goes through the city by itself for a minute and says how smooth it is, as a text to copy.
- **Blender**: a shape made with Blender becomes a part of the game with `npm run models`, see [models/README.md](../models/README.md). Tried
  on Windows with Blender 5.3.1, with a script and with a file made by hand, and looked at in a street by day and by night. Not tried on a
  Mac. Nothing in the game uses it yet; the example is a small shelter.
- **Online**: settings for GitHub Pages and Vercel.

## How it was checked

- `npm test`: 201 tests (planner, guide, ways on foot, changing at Masjid Jamek, ramps, fares, lesson, trains, sitting
  down, ends of the lines, streets and houses, stairs of the stations, jumping to a place, traffic, people, picture speed,
  the voice, unpacking, landmarks, stations with a look of their own). 200 pass; one about a wall at Masjid Jamek fails.
- A robot walked every way in all stations (over 1,000 ways), again with the city around it, made all changes between
  lines, walked from 48 street corners to a station, and finished whole practice trips.
- At Masjid Jamek, first with the last step connected for a trial, in the browser of the Claude app on a Mac: from the Kelana
  Jaya Line into the train to Ampang and back, with the guide and by the signs alone, by day and by night, also on 320 x 568.
- At Masjid Jamek as it is connected now, in hidden Chrome on Windows: with the guide to and from both raised platforms, three
  trips by day and one at night, and two of them on imitated phones (390 x 844 and 320 x 568). By the signs alone only from
  the Kelana Jaya Line to platform 2.
- Hidden Chrome on one Windows laptop, imitating screens from 320 x 568 to 3840 x 2160, slow processors, browsers
  without newer features, lost graphics and crashes. Also with Vulkan, as newer Android phones draw, and with OpenGL.
  And inside a protected frame of another page, as on claude.ai, with mouse and keys and with a finger.
  Also without helpers in the background, with broken ones, and with files that cannot be loaded.
  How smooth it was: [devices.md](devices.md).
- Firefox and Safari on a Mac: "Check this device", the city by day and by night, a station under the ground, a train
  from inside, the lesson and a whole practice trip. Every sound was as loud as in Chrome, and the voice spoke. In Safari
  two fingers on a real trackpad make the map larger, and the page around it stays as it is.
- Safari on an imitated iPhone: "Check this device", the lesson and a whole practice trip, turning and unfolding it, two
  fingers at once, another app and the lock screen, the sounds and the voice.
- A real iPhone with Safari: "Check this device" three times, once in low power mode, all sounds and the voice by ear, the
  lock screen and another app. The sound came back by itself.

## Not checked, or not perfect

The next steps are in [NEXT.md](NEXT.md).

- The walk at Masjid Jamek: one test fails, and since it was connected nobody has run the build or the check of the devices,
  reviewed the code, or walked back from platform 1 by the signs alone. See job 7a in [NEXT.md](NEXT.md#7a-change-trains-on-foot).
- Two real phones were used: Android with Chrome (61 pictures a second, 100 % even) and an iPhone with Safari (60, 97 to
  99 %; 30 in low power mode). No tablet and no weak phone; they were only imitated, so nobody knows how smooth the game
  is there.
- **These phones have to be measured again.** These faults were found and mended afterwards: trees and street lamps close to
  the player were drawn at the Petronas Towers instead, every second far tree was missing, and on the level "medium" the sky
  was black and floors and walls had dark stripes. That gave them more to draw. Then the people and cars went away, which
  gives them less to do. On weak devices the picture also stayed dark for 14 seconds after some jumps, for example to KLCC
  station; now it takes one second. A laptop, a Mac with Safari and Firefox, and the
  imitated phones are smooth, but a weak one has only 28 to 52 pictures a second, see [devices.md](devices.md).
- The new start and the city without people and cars were tried in Chrome and in Safari on an imitated iPhone. Safari on a
  Mac, Firefox and real phones are still missing, see job 8 in [NEXT.md](NEXT.md).
- Bukit Bintang was looked at in the built-in browser of one Mac, by day and by night, on "high" and "lowest", and a robot walked
  into all entrances, through the hall to both platforms, back out by every exit, and over the bridges. An imitated good phone
  is as smooth there as before (60 pictures a second); for the weak one see [devices.md](devices.md). Simplified: the hall is shorter than the real one and has no shops, there are no lifts, Pintu B
  is missing because the map shows none that is open, the screen goes dark for a moment on the escalators, shop names hang on
  the closest shop front of the map, and the places of bus stops, stalls and motorbikes are typical.
- The paths of the map end at the stairs of all underground stations; before, they lay over the stairs at 42 of 62 exits. Exit B
  of Tun Razak Exchange still stands in the middle of a zebra crossing.
- On a laptop with a simple graphics chip nearly all pictures come on time in a window of 1366 × 768. In a window of 1920 × 1080
  the monorail has only about 50 pictures a second, and about 20 of 100 come late.
- GitHub Pages and Vercel were prepared, but nobody has tried them.
- Somebody listened to the sounds on an iPhone only, before the fountains had one. On computers they were just measured.
- The 3D city needs WebGL 2. Phones that are too slow for it get the lesson and the map.
- The map does not say how high bridges are. The heights follow rules: room for cars and trains below, ramps after them.
- Shops are typical ones, not the real shop of each address, except the names around Bukit Bintang.
- "Arrive" in the route planner is real time. The day in the city runs 24 times faster.
- Changes for some weeks, such as closed platforms or fewer trains, are left out.
- Fares are those of June 2026.

## Renewing the map

`npm run data:fetch`, then `npm run data:build`. Run `npm test` afterwards, and look at the stations.
